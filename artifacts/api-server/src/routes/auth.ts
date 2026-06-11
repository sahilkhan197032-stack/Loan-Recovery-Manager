import { Router, type IRouter } from "express";
import { db, usersTable, agentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { LoginBody } from "@workspace/api-zod";
import { hashPassword, verifyPassword } from "../lib/auth";

const router: IRouter = Router();

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { username, password } = parsed.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username));

  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  if (!user.isActive) {
    res.status(401).json({ error: "Account is inactive" });
    return;
  }

  let agentId: number | null = null;
  if (user.role === "agent") {
    const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.userId, user.id));
    agentId = agent?.id ?? null;
  }

  req.session = req.session || {};
  (req as any).session.userId = user.id;
  (req as any).session.role = user.role;

  res.cookie("session_user_id", user.id.toString(), { httpOnly: true, sameSite: "lax" });
  res.cookie("session_user_role", user.role, { httpOnly: true, sameSite: "lax" });

  res.json({
    user: { id: user.id, username: user.username, role: user.role, name: user.name, agentId },
    token: Buffer.from(`${user.id}:${user.role}`).toString("base64"),
  });
});

router.post("/auth/logout", async (_req, res): Promise<void> => {
  res.clearCookie("session_user_id");
  res.clearCookie("session_user_role");
  res.json({ success: true });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const userIdCookie = req.cookies?.session_user_id;
  const authHeader = req.headers.authorization;

  let userId: number | null = null;

  if (authHeader?.startsWith("Bearer ")) {
    try {
      const decoded = Buffer.from(authHeader.slice(7), "base64").toString();
      userId = parseInt(decoded.split(":")[0], 10);
    } catch {}
  } else if (userIdCookie) {
    userId = parseInt(userIdCookie, 10);
  }

  if (!userId || isNaN(userId)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));

  if (!user || !user.isActive) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  let agentId: number | null = null;
  if (user.role === "agent") {
    const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.userId, user.id));
    agentId = agent?.id ?? null;
  }

  res.json({ id: user.id, username: user.username, role: user.role, name: user.name, agentId });
});

// PATCH /api/me/password — change own password (any authenticated role, cookie or Bearer)
router.patch("/me/password", async (req, res): Promise<void> => {
  const userIdCookie = req.cookies?.session_user_id;
  const authHeader = req.headers.authorization;

  let userId: number | null = null;
  if (authHeader?.startsWith("Bearer ")) {
    try {
      const decoded = Buffer.from(authHeader.slice(7), "base64").toString();
      userId = parseInt(decoded.split(":")[0], 10);
    } catch { /* ignore */ }
  } else if (userIdCookie) {
    userId = parseInt(userIdCookie, 10);
  }

  if (!userId || isNaN(userId)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { currentPassword, newPassword } = req.body ?? {};
  if (!currentPassword || !newPassword || typeof newPassword !== "string" || newPassword.length < 6) {
    res.status(400).json({ error: "currentPassword and newPassword (min 6 chars) required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  if (!verifyPassword(currentPassword, user.passwordHash)) {
    res.status(401).json({ error: "Current password is incorrect" });
    return;
  }

  await db.update(usersTable)
    .set({ passwordHash: hashPassword(newPassword) })
    .where(eq(usersTable.id, userId));

  res.json({ success: true });
});

// POST /api/users — create admin/hr user (admin only)
router.post("/users", async (req, res): Promise<void> => {
  const userIdCookie = req.cookies?.session_user_id;
  const userId = userIdCookie ? parseInt(userIdCookie, 10) : null;

  if (!userId || isNaN(userId)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const [requestingUser] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!requestingUser || requestingUser.role !== "admin") {
    res.status(403).json({ error: "Admin access required" });
    return;
  }

  const { name, username, password, role } = req.body ?? {};
  if (!name || !username || !password || !role || !["admin", "hr"].includes(role)) {
    res.status(400).json({ error: "name, username, password, and role (admin|hr) required" });
    return;
  }
  if (typeof password !== "string" || password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters" });
    return;
  }

  const existing = await db.select().from(usersTable).where(eq(usersTable.username, username));
  if (existing.length > 0) {
    res.status(409).json({ error: "Username already exists" });
    return;
  }

  const [newUser] = await db.insert(usersTable).values({
    username,
    passwordHash: hashPassword(password),
    role,
    name,
    isActive: true,
  }).returning();

  res.status(201).json({ id: newUser.id, username: newUser.username, role: newUser.role, name: newUser.name });
});

export default router;
