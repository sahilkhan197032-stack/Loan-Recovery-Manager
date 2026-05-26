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
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      name: user.name,
      agentId,
    },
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
    } catch {
      // ignore
    }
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

  res.json({
    id: user.id,
    username: user.username,
    role: user.role,
    name: user.name,
    agentId,
  });
});

export default router;
