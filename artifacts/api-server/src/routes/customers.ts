import { Router, type IRouter } from "express";
import { db, customersTable, agentsTable, emisTable } from "@workspace/db";
import { eq, like, and, ne, sql, desc } from "drizzle-orm";
import {
  CreateCustomerBody,
  UpdateCustomerBody,
  GetCustomerParams,
  UpdateCustomerParams,
  DeleteCustomerParams,
  ListCustomersQueryParams,
  ReassignCustomersBody,
} from "@workspace/api-zod";
import { generateLoanId } from "../lib/auth";

const router: IRouter = Router();

function computeEmiSchedule(customer: typeof customersTable.$inferSelect) {
  const startDate = new Date(customer.loanStartDate);
  const endDate = new Date(customer.loanEndDate);
  const months: string[] = [];

  let current = new Date(startDate);
  while (current <= endDate) {
    const year = current.getFullYear();
    const month = (current.getMonth() + 1).toString().padStart(2, "0");
    const day = customer.emiDueDate.toString().padStart(2, "0");
    months.push(`${year}-${month}-${day}`);
    current.setMonth(current.getMonth() + 1);
  }
  return months;
}

async function buildCustomerResponse(customer: typeof customersTable.$inferSelect) {
  const agent = customer.agentId
    ? (await db.select().from(agentsTable).where(eq(agentsTable.id, customer.agentId)))[0]
    : null;

  const emis = await db.select().from(emisTable).where(eq(emisTable.customerId, customer.id));
  const paidEmis = emis.filter((e) => e.status === "paid").length;
  const overdueEmis = emis.filter((e) => e.status === "overdue").length;
  const pendingEmis = emis.filter((e) => e.status === "pending").length;

  return {
    ...customer,
    agentName: agent?.name ?? null,
    totalEmis: emis.length,
    paidEmis,
    pendingEmis,
    overdueEmis,
    createdAt: customer.createdAt.toISOString(),
  };
}

router.get("/customers", async (req, res): Promise<void> => {
  const parsed = ListCustomersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { search, agentId, status } = parsed.data;

  let query = db.select().from(customersTable);
  const conditions = [];

  if (search) {
    conditions.push(
      sql`(${customersTable.name} ILIKE ${'%' + search + '%'} OR ${customersTable.mobile} ILIKE ${'%' + search + '%'} OR ${customersTable.loanId} ILIKE ${'%' + search + '%'})`
    );
  }
  if (agentId) {
    conditions.push(eq(customersTable.agentId, agentId));
  }
  if (status) {
    conditions.push(eq(customersTable.status, status));
  }

  const rows = conditions.length > 0
    ? await db.select().from(customersTable).where(and(...conditions)).orderBy(desc(customersTable.createdAt))
    : await db.select().from(customersTable).orderBy(desc(customersTable.createdAt));

  const result = await Promise.all(rows.map(buildCustomerResponse));
  res.json(result);
});

router.post("/customers", async (req, res): Promise<void> => {
  const parsed = CreateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const loanId = generateLoanId();

  const [customer] = await db.insert(customersTable).values({
    ...parsed.data,
    loanId,
    status: "active",
  }).returning();

  const schedule = computeEmiSchedule(customer);
  for (let i = 0; i < schedule.length; i++) {
    await db.insert(emisTable).values({
      customerId: customer.id,
      emiNumber: i + 1,
      dueDate: schedule[i],
      amount: customer.emiAmount,
      status: "pending",
    });
  }

  const response = await buildCustomerResponse(customer);
  res.status(201).json(response);
});

router.get("/customers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetCustomerParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, params.data.id));

  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  const base = await buildCustomerResponse(customer);
  const agent = customer.agentId
    ? (await db.select().from(agentsTable).where(eq(agentsTable.id, customer.agentId)))[0]
    : null;

  const emis = await db.select().from(emisTable).where(eq(emisTable.customerId, customer.id)).orderBy(emisTable.emiNumber);

  const emiList = await Promise.all(emis.map(async (e) => {
    const collAgent = e.collectedByAgentId
      ? (await db.select().from(agentsTable).where(eq(agentsTable.id, e.collectedByAgentId)))[0]
      : null;
    return {
      ...e,
      collectedByAgentName: collAgent?.name ?? null,
    };
  }));

  res.json({ ...base, emis: emiList });
});

router.patch("/customers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateCustomerParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateCustomerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [customer] = await db.update(customersTable)
    .set(parsed.data)
    .where(eq(customersTable.id, params.data.id))
    .returning();

  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  const response = await buildCustomerResponse(customer);
  res.json(response);
});

router.post("/customers/reassign", async (req, res): Promise<void> => {
  if (req.cookies?.session_user_role !== "admin") {
    res.status(403).json({ error: "Admin only" });
    return;
  }

  const parsed = ReassignCustomersBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { fromAgentId, toAgentId } = parsed.data;

  if (fromAgentId === toAgentId) {
    res.status(400).json({ error: "Source and destination agent must be different." });
    return;
  }

  const [toAgent] = await db.select({ id: agentsTable.id }).from(agentsTable).where(eq(agentsTable.id, toAgentId));
  if (!toAgent) {
    res.status(400).json({ error: "Destination agent not found." });
    return;
  }

  const updated = await db
    .update(customersTable)
    .set({ agentId: toAgentId })
    .where(eq(customersTable.agentId, fromAgentId))
    .returning({ id: customersTable.id });

  res.json({ count: updated.length, message: `${updated.length} customer(s) reassigned successfully.` });
});

router.delete("/customers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteCustomerParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const unpaidEmis = await db
    .select({ id: emisTable.id })
    .from(emisTable)
    .where(and(eq(emisTable.customerId, params.data.id), ne(emisTable.status, "paid")));

  if (unpaidEmis.length > 0) {
    res.status(409).json({
      error: `Cannot delete customer. ${unpaidEmis.length} EMI(s) are not yet completed. All EMIs must be paid before deleting a customer.`,
    });
    return;
  }

  await db.delete(emisTable).where(eq(emisTable.customerId, params.data.id));
  const [customer] = await db.delete(customersTable).where(eq(customersTable.id, params.data.id)).returning();

  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
