import { Router, type IRouter } from "express";
import { db, rdCredentialsTable, usersTable, agentsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { compareTemplates } from "../lib/fingerprint-match";

const router: IRouter = Router();

// ── Enroll ─────────────────────────────────────────────────────────────────

router.post("/auth/rdservice/enroll", async (req, res): Promise<void> => {
  const userId = req.cookies?.session_user_id
    ? parseInt(req.cookies.session_user_id, 10)
    : null;
  if (!userId || isNaN(userId)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user || user.role !== "admin") {
    res.status(403).json({ error: "Admin only" });
    return;
  }

  const { isoTemplate, deviceName, deviceModel, quality } = req.body ?? {};
  if (!isoTemplate || typeof isoTemplate !== "string") {
    res.status(400).json({ error: "isoTemplate required" });
    return;
  }

  await db.insert(rdCredentialsTable).values({
    userId,
    isoTemplate,
    deviceName: typeof deviceName === "string" && deviceName.trim() ? deviceName.trim() : null,
    deviceModel: typeof deviceModel === "string" && deviceModel.trim() ? deviceModel.trim() : null,
    quality: typeof quality === "number" ? quality : null,
  });

  res.json({ success: true });
});

// ── List ───────────────────────────────────────────────────────────────────

router.get("/auth/rdservice/credentials", async (req, res): Promise<void> => {
  const userId = req.cookies?.session_user_id
    ? parseInt(req.cookies.session_user_id, 10)
    : null;
  if (!userId || isNaN(userId)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const creds = await db
    .select({
      id: rdCredentialsTable.id,
      deviceName: rdCredentialsTable.deviceName,
      deviceModel: rdCredentialsTable.deviceModel,
      quality: rdCredentialsTable.quality,
      createdAt: rdCredentialsTable.createdAt,
    })
    .from(rdCredentialsTable)
    .where(eq(rdCredentialsTable.userId, userId));

  res.json(creds);
});

// ── Delete ─────────────────────────────────────────────────────────────────

router.delete("/auth/rdservice/credentials/:id", async (req, res): Promise<void> => {
  const userId = req.cookies?.session_user_id
    ? parseInt(req.cookies.session_user_id, 10)
    : null;
  if (!userId || isNaN(userId)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const credId = parseInt(req.params.id, 10);
  if (isNaN(credId)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  await db
    .delete(rdCredentialsTable)
    .where(
      and(
        eq(rdCredentialsTable.id, credId),
        eq(rdCredentialsTable.userId, userId),
      ),
    );

  res.json({ success: true });
});

// ── Verify & login ─────────────────────────────────────────────────────────

router.post("/auth/rdservice/verify", async (req, res): Promise<void> => {
  const { isoTemplate, username } = req.body ?? {};
  if (!isoTemplate || typeof isoTemplate !== "string") {
    res.status(400).json({ error: "isoTemplate required" });
    return;
  }

  // Find candidate user(s) to match against
  let userIds: number[] = [];

  if (username && typeof username === "string") {
    const [user] = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.username, username));
    if (user) userIds = [user.id];
  }

  // If no username provided, try all stored templates (1:N match)
  const creds = userIds.length
    ? await db
        .select()
        .from(rdCredentialsTable)
        .where(eq(rdCredentialsTable.userId, userIds[0]))
    : await db.select().from(rdCredentialsTable);

  if (creds.length === 0) {
    res.status(401).json({ error: "No fingerprints enrolled for this user" });
    return;
  }

  let bestScore = 0;
  let matchedUserId: number | null = null;

  for (const cred of creds) {
    const result = compareTemplates(cred.isoTemplate, isoTemplate);
    if (result.score > bestScore) {
      bestScore = result.score;
      if (result.matched) matchedUserId = cred.userId;
    }
  }

  if (!matchedUserId) {
    res.status(401).json({ error: `Fingerprint not recognised (score ${bestScore})` });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, matchedUserId));

  if (!user || !user.isActive) {
    res.status(401).json({ error: "Account inactive" });
    return;
  }

  res.cookie("session_user_id", user.id.toString(), { httpOnly: true, sameSite: "lax" });
  res.cookie("session_user_role", user.role, { httpOnly: true, sameSite: "lax" });

  let agentId: number | null = null;
  if (user.role === "agent") {
    const [agent] = await db
      .select()
      .from(agentsTable)
      .where(eq(agentsTable.userId, user.id));
    agentId = agent?.id ?? null;
  }

  res.json({
    user: { id: user.id, username: user.username, role: user.role, name: user.name, agentId },
    token: Buffer.from(`${user.id}:${user.role}`).toString("base64"),
    score: bestScore,
  });
});

export default router;
