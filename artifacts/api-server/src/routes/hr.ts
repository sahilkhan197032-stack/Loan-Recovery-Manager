import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword } from "../lib/auth";

const router: IRouter = Router();

function buildHrUserResponse(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    mobile: user.mobile ?? null,
    email: user.email ?? null,
    address: user.address ?? null,
    photoUrl: user.photoUrl ?? null,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
  };
}

router.get("/hr-users", async (_req, res): Promise<void> => {
  const users = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.role, "hr"))
    .orderBy(usersTable.createdAt);
  res.json(users.map(buildHrUserResponse));
});

router.post("/hr-users", async (req, res): Promise<void> => {
  const { name, username, password, mobile, email, address, photoUrl } = req.body ?? {};

  if (!name || !username || !password) {
    res.status(400).json({ error: "name, username, and password are required" });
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

  const [user] = await db
    .insert(usersTable)
    .values({
      username,
      passwordHash: hashPassword(password),
      role: "hr",
      name,
      mobile: mobile || null,
      email: email || null,
      address: address || null,
      photoUrl: photoUrl || null,
      isActive: true,
    })
    .returning();

  res.status(201).json(buildHrUserResponse(user));
});

router.patch("/hr-users/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const { name, mobile, email, address, photoUrl, isActive, password } = req.body ?? {};

  const update: Record<string, unknown> = {};
  if (name !== undefined) update.name = name;
  if (mobile !== undefined) update.mobile = mobile;
  if (email !== undefined) update.email = email;
  if (address !== undefined) update.address = address;
  if (photoUrl !== undefined) update.photoUrl = photoUrl;
  if (isActive !== undefined) update.isActive = isActive;
  if (password) update.passwordHash = hashPassword(password);

  if (Object.keys(update).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const [user] = await db
    .update(usersTable)
    .set(update)
    .where(eq(usersTable.id, id))
    .returning();

  if (!user || user.role !== "hr") {
    res.status(404).json({ error: "HR user not found" });
    return;
  }

  res.json(buildHrUserResponse(user));
});

router.delete("/hr-users/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [user] = await db
    .delete(usersTable)
    .where(eq(usersTable.id, id))
    .returning();

  if (!user || user.role !== "hr") {
    res.status(404).json({ error: "HR user not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
