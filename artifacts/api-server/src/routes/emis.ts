import { Router, type IRouter } from "express";
import { db, emisTable, customersTable, agentsTable } from "@workspace/db";
import { eq, lt, and, desc } from "drizzle-orm";
import {
  ListCustomerEmisParams,
  MarkEmiPaidParams,
  MarkEmiPaidBody,
  MarkEmiUnpaidParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/customers/:id/emis", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = ListCustomerEmisParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const emis = await db.select().from(emisTable)
    .where(eq(emisTable.customerId, params.data.id))
    .orderBy(emisTable.emiNumber);

  const result = await Promise.all(emis.map(async (e) => {
    const agent = e.collectedByAgentId
      ? (await db.select().from(agentsTable).where(eq(agentsTable.id, e.collectedByAgentId)))[0]
      : null;
    return { ...e, collectedByAgentName: agent?.name ?? null };
  }));

  res.json(result);
});

router.post("/emis/:id/pay", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = MarkEmiPaidParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = MarkEmiPaidBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const authHeader = req.headers.authorization;
  let agentId: number | null = null;
  if (authHeader?.startsWith("Bearer ")) {
    try {
      const decoded = Buffer.from(authHeader.slice(7), "base64").toString();
      const userId = parseInt(decoded.split(":")[0], 10);
      const role = decoded.split(":")[1];
      if (role === "agent") {
        const [agent] = await db.select().from(agentsTable).where(eq(agentsTable.userId, userId));
        agentId = agent?.id ?? null;
      }
    } catch { /* ignore */ }
  }

  const today = new Date().toISOString().split("T")[0];

  const [emi] = await db.update(emisTable).set({
    status: "paid",
    paidDate: parsed.data.paidDate ?? today,
    paidAmount: parsed.data.paidAmount,
    collectionNote: parsed.data.collectionNote ?? null,
    proofUrl: parsed.data.proofUrl ?? null,
    collectedByAgentId: agentId,
    paymentMethod: (parsed.data as any).paymentMethod ?? null,
  }).where(eq(emisTable.id, params.data.id)).returning();

  if (!emi) {
    res.status(404).json({ error: "EMI not found" });
    return;
  }

  const agent = emi.collectedByAgentId
    ? (await db.select().from(agentsTable).where(eq(agentsTable.id, emi.collectedByAgentId)))[0]
    : null;

  res.json({ ...emi, collectedByAgentName: agent?.name ?? null });
});

router.post("/emis/:id/unpay", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = MarkEmiUnpaidParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [emi] = await db.update(emisTable).set({
    status: "pending",
    paidDate: null,
    paidAmount: null,
    collectionNote: null,
    proofUrl: null,
    collectedByAgentId: null,
  }).where(eq(emisTable.id, params.data.id)).returning();

  if (!emi) {
    res.status(404).json({ error: "EMI not found" });
    return;
  }

  res.json({ ...emi, collectedByAgentName: null });
});

router.get("/emis/overdue", async (req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];

  const overdueEmis = await db.select().from(emisTable)
    .where(and(
      eq(emisTable.status, "pending"),
      lt(emisTable.dueDate, today)
    ))
    .orderBy(emisTable.dueDate);

  // Mark them as overdue in the DB
  for (const emi of overdueEmis) {
    await db.update(emisTable).set({ status: "overdue" }).where(eq(emisTable.id, emi.id));
  }

  const allOverdue = await db.select().from(emisTable)
    .where(eq(emisTable.status, "overdue"))
    .orderBy(emisTable.dueDate);

  const result = await Promise.all(allOverdue.map(async (e) => {
    const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, e.customerId));
    const agent = customer?.agentId
      ? (await db.select().from(agentsTable).where(eq(agentsTable.id, customer.agentId)))[0]
      : null;

    const daysOverdue = Math.floor((new Date().getTime() - new Date(e.dueDate).getTime()) / (1000 * 60 * 60 * 24));

    return {
      id: e.id,
      customerId: e.customerId,
      customerName: customer?.name ?? "Unknown",
      loanId: customer?.loanId ?? "",
      mobile: customer?.mobile ?? "",
      emiNumber: e.emiNumber,
      dueDate: e.dueDate,
      amount: e.amount,
      status: e.status as "pending" | "paid" | "overdue",
      daysOverdue,
      agentName: agent?.name ?? null,
    };
  }));

  res.json(result);
});

export default router;
