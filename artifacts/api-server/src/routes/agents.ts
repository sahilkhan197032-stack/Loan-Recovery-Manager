import { Router, type IRouter } from "express";
import { db, agentsTable, usersTable, customersTable, emisTable } from "@workspace/db";
import { eq, sql, and } from "drizzle-orm";
import {
  CreateAgentBody,
  UpdateAgentBody,
  GetAgentParams,
  UpdateAgentParams,
  DeleteAgentParams,
  GetAgentCustomersParams,
  AssignCustomerToAgentParams,
  AssignCustomerToAgentBody,
  GetAgentPerformanceParams,
} from "@workspace/api-zod";
import { hashPassword } from "../lib/auth";

const router: IRouter = Router();

async function buildAgentResponse(agent: typeof agentsTable.$inferSelect) {
  const customers = await db.select().from(customersTable).where(eq(customersTable.agentId, agent.id));
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, agent.userId));

  const paidEmis = await db.select().from(emisTable).where(
    and(eq(emisTable.collectedByAgentId, agent.id), eq(emisTable.status, "paid"))
  );

  const totalCollected = paidEmis.reduce((sum, e) => sum + (e.paidAmount ?? 0), 0);

  return {
    id: agent.id,
    name: agent.name,
    username: user?.username ?? "",
    mobile: agent.mobile,
    email: agent.email ?? null,
    photoUrl: agent.photoUrl ?? null,
    address: agent.address ?? null,
    isActive: agent.isActive,
    assignedCustomers: customers.length,
    totalCollected,
    createdAt: agent.createdAt.toISOString(),
  };
}

router.get("/agents", async (_req, res): Promise<void> => {
  const agents = await db.select().from(agentsTable).orderBy(agentsTable.createdAt);
  const result = await Promise.all(agents.map(buildAgentResponse));
  res.json(result);
});

router.post("/agents", async (req, res): Promise<void> => {
  const parsed = CreateAgentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { username, password, name, mobile, email, photoUrl, address } = parsed.data;

  const [user] = await db.insert(usersTable).values({
    username,
    passwordHash: hashPassword(password),
    role: "agent",
    name,
    isActive: true,
  }).returning();

  const [agent] = await db.insert(agentsTable).values({
    userId: user.id,
    name,
    mobile,
    email: email ?? null,
    photoUrl: photoUrl ?? null,
    address: address ?? null,
    isActive: true,
  }).returning();

  const response = await buildAgentResponse(agent);
  res.status(201).json(response);
});

router.get("/agents/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetAgentParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.id, params.data.id));
  if (!agent) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }

  res.json(await buildAgentResponse(agent));
});

router.patch("/agents/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateAgentParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateAgentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { password, name, mobile, email, photoUrl, address, isActive } = parsed.data;

  const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.id, params.data.id));
  if (!agent) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }

  if (password || name !== undefined || isActive !== undefined) {
    const userUpdate: Record<string, unknown> = {};
    if (name) userUpdate.name = name;
    if (password) userUpdate.passwordHash = hashPassword(password);
    if (isActive !== undefined) userUpdate.isActive = isActive;
    if (Object.keys(userUpdate).length > 0) {
      await db.update(usersTable).set(userUpdate).where(eq(usersTable.id, agent.userId));
    }
  }

  const agentUpdate: Record<string, unknown> = {};
  if (name) agentUpdate.name = name;
  if (mobile) agentUpdate.mobile = mobile;
  if (email !== undefined) agentUpdate.email = email;
  if (photoUrl !== undefined) agentUpdate.photoUrl = photoUrl;
  if (address !== undefined) agentUpdate.address = address;
  if (isActive !== undefined) agentUpdate.isActive = isActive;

  let updated = agent;
  if (Object.keys(agentUpdate).length > 0) {
    [updated] = await db.update(agentsTable).set(agentUpdate).where(eq(agentsTable.id, params.data.id)).returning();
  }

  res.json(await buildAgentResponse(updated));
});

router.delete("/agents/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteAgentParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.id, params.data.id));
  if (!agent) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }

  await db.update(customersTable).set({ agentId: null }).where(eq(customersTable.agentId, params.data.id));
  await db.update(emisTable).set({ collectedByAgentId: null }).where(eq(emisTable.collectedByAgentId, params.data.id));
  await db.delete(agentsTable).where(eq(agentsTable.id, params.data.id));
  await db.delete(usersTable).where(eq(usersTable.id, agent.userId));

  res.sendStatus(204);
});

router.get("/agents/:id/customers", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetAgentCustomersParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const customers = await db.select().from(customersTable)
    .where(eq(customersTable.agentId, params.data.id))
    .orderBy(customersTable.createdAt);

  const result = await Promise.all(customers.map(async (c) => {
    const emis = await db.select().from(emisTable).where(eq(emisTable.customerId, c.id));
    return {
      ...c,
      agentName: null,
      totalEmis: emis.length,
      paidEmis: emis.filter(e => e.status === "paid").length,
      pendingEmis: emis.filter(e => e.status === "pending").length,
      overdueEmis: emis.filter(e => e.status === "overdue").length,
      createdAt: c.createdAt.toISOString(),
    };
  }));

  res.json(result);
});

router.post("/agents/:id/assign", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = AssignCustomerToAgentParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = AssignCustomerToAgentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await db.update(customersTable)
    .set({ agentId: params.data.id })
    .where(eq(customersTable.id, parsed.data.customerId));

  res.json({ success: true });
});

router.get("/agents/:id/performance", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetAgentPerformanceParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.id, params.data.id));
  if (!agent) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }

  const customers = await db.select().from(customersTable).where(eq(customersTable.agentId, params.data.id));
  const allEmis = await db.select().from(emisTable).where(eq(emisTable.collectedByAgentId, params.data.id));

  const paidEmis = allEmis.filter(e => e.status === "paid");
  const totalCollected = paidEmis.length;
  const collectedAmount = paidEmis.reduce((s, e) => s + (e.paidAmount ?? 0), 0);

  // Monthly breakdown for last 6 months
  const months: Array<{ month: string; amount: number; count: number }> = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const label = d.toLocaleString("default", { month: "short", year: "numeric" });
    const key = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`;
    const monthEmis = paidEmis.filter(e => e.paidDate?.startsWith(key));
    months.push({
      month: label,
      amount: monthEmis.reduce((s, e) => s + (e.paidAmount ?? 0), 0),
      count: monthEmis.length,
    });
  }

  res.json({
    agentId: agent.id,
    agentName: agent.name,
    totalAssigned: customers.length,
    totalCollected,
    collectedAmount,
    collectionRate: customers.length > 0 ? (totalCollected / customers.length) * 100 : 0,
    monthlyBreakdown: months,
  });
});

export default router;
