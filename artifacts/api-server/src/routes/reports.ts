import { Router, type IRouter } from "express";
import { db, emisTable, customersTable, agentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  GetDailyCollectionReportQueryParams,
  GetCustomerStatementParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/reports/daily-collection", async (req, res): Promise<void> => {
  const parsed = GetDailyCollectionReportQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const date = parsed.data.date ?? new Date().toISOString().split("T")[0];

  const paidEmis = await db.select().from(emisTable).where(eq(emisTable.status, "paid"));
  const dateEmis = paidEmis.filter(e => e.paidDate?.startsWith(date));

  const collections = await Promise.all(dateEmis.map(async (e) => {
    const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, e.customerId));
    const agent = e.collectedByAgentId
      ? (await db.select().from(agentsTable).where(eq(agentsTable.id, e.collectedByAgentId)))[0]
      : null;
    return {
      id: e.id,
      customerId: e.customerId,
      customerName: customer?.name ?? "Unknown",
      loanId: customer?.loanId ?? "",
      emiId: e.id,
      emiNumber: e.emiNumber,
      amount: e.paidAmount ?? e.amount,
      collectedAt: e.paidDate ?? date,
      agentId: e.collectedByAgentId ?? null,
      agentName: agent?.name ?? null,
      note: e.collectionNote ?? null,
      proofUrl: e.proofUrl ?? null,
    };
  }));

  res.json({
    date,
    totalCollected: dateEmis.length,
    totalAmount: dateEmis.reduce((s, e) => s + (e.paidAmount ?? e.amount), 0),
    collections,
  });
});

router.get("/reports/customer-statement/:customerId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.customerId) ? req.params.customerId[0] : req.params.customerId;
  const params = GetCustomerStatementParams.safeParse({ customerId: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, params.data.customerId));
  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  const agent = customer.agentId
    ? (await db.select().from(agentsTable).where(eq(agentsTable.id, customer.agentId)))[0]
    : null;

  const emis = await db.select().from(emisTable)
    .where(eq(emisTable.customerId, customer.id));

  const emiList = await Promise.all(emis.map(async (e) => {
    const collAgent = e.collectedByAgentId
      ? (await db.select().from(agentsTable).where(eq(agentsTable.id, e.collectedByAgentId)))[0]
      : null;
    return { ...e, collectedByAgentName: collAgent?.name ?? null };
  }));

  const totalPaid = emiList.filter(e => e.status === "paid").reduce((s, e) => s + (e.paidAmount ?? 0), 0);
  const totalDue = emiList.reduce((s, e) => s + e.amount, 0);
  const totalPending = emiList.filter(e => e.status !== "paid").reduce((s, e) => s + e.amount, 0);

  const paidEmisCount = emiList.filter(e => e.status === "paid").length;
  const overdueEmisCount = emiList.filter(e => e.status === "overdue").length;
  const pendingEmisCount = emiList.filter(e => e.status === "pending").length;

  res.json({
    customer: {
      ...customer,
      agentName: agent?.name ?? null,
      totalEmis: emis.length,
      paidEmis: paidEmisCount,
      pendingEmis: pendingEmisCount,
      overdueEmis: overdueEmisCount,
      createdAt: customer.createdAt.toISOString(),
    },
    emis: emiList,
    totalPaid,
    totalDue,
    totalPending,
  });
});

export default router;
