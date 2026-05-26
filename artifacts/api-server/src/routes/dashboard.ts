import { Router, type IRouter } from "express";
import { db, customersTable, emisTable, agentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const customers = await db.select().from(customersTable);
  const emis = await db.select().from(emisTable);

  const today = new Date().toISOString().split("T")[0];
  const thisMonth = today.substring(0, 7);

  const totalCustomers = customers.length;
  const totalActiveLoans = customers.filter(c => c.status === "active" || c.status === "overdue").length;
  const totalPaidEmi = emis.filter(e => e.status === "paid").length;
  const totalOverdueEmi = emis.filter(e => e.status === "overdue").length;
  const totalPendingEmi = emis.filter(e => e.status === "pending").length;
  const totalCollectionAmount = emis.filter(e => e.status === "paid").reduce((s, e) => s + (e.paidAmount ?? 0), 0);
  const todayCollection = emis.filter(e => e.paidDate === today).reduce((s, e) => s + (e.paidAmount ?? 0), 0);
  const thisMonthCollection = emis.filter(e => e.paidDate?.startsWith(thisMonth)).reduce((s, e) => s + (e.paidAmount ?? 0), 0);

  res.json({
    totalCustomers,
    totalActiveLoans,
    totalPendingEmi,
    totalPaidEmi,
    totalOverdueEmi,
    totalCollectionAmount,
    todayCollection,
    thisMonthCollection,
  });
});

router.get("/dashboard/collection-trend", async (_req, res): Promise<void> => {
  const emis = await db.select().from(emisTable).where(eq(emisTable.status, "paid"));

  const trend = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const label = d.toLocaleString("default", { month: "short", year: "numeric" });
    const key = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`;
    const monthEmis = emis.filter(e => e.paidDate?.startsWith(key));
    trend.push({
      month: label,
      amount: monthEmis.reduce((s, e) => s + (e.paidAmount ?? 0), 0),
      count: monthEmis.length,
    });
  }

  res.json(trend);
});

router.get("/dashboard/agent-collection", async (_req, res): Promise<void> => {
  const agents = await db.select().from(agentsTable);
  const emis = await db.select().from(emisTable).where(eq(emisTable.status, "paid"));

  const result = await Promise.all(agents.map(async (agent) => {
    const customers = await db.select().from(customersTable).where(eq(customersTable.agentId, agent.id));
    const agentEmis = emis.filter(e => e.collectedByAgentId === agent.id);
    const pendingCount = (await db.select().from(emisTable)).filter(
      e => e.collectedByAgentId === agent.id && e.status === "pending"
    ).length;

    return {
      agentId: agent.id,
      agentName: agent.name,
      collected: agentEmis.length,
      amount: agentEmis.reduce((s, e) => s + (e.paidAmount ?? 0), 0),
      pending: pendingCount,
    };
  }));

  res.json(result);
});

router.get("/dashboard/overdue-summary", async (_req, res): Promise<void> => {
  const today = new Date();
  const overdueEmis = await db.select().from(emisTable).where(eq(emisTable.status, "overdue"));

  let lessThan7 = 0;
  let between7And30 = 0;
  let moreThan30 = 0;
  let totalAmount = 0;

  for (const emi of overdueEmis) {
    const days = Math.floor((today.getTime() - new Date(emi.dueDate).getTime()) / (1000 * 60 * 60 * 24));
    totalAmount += emi.amount;
    if (days < 7) lessThan7++;
    else if (days <= 30) between7And30++;
    else moreThan30++;
  }

  res.json({
    total: overdueEmis.length,
    lessThan7Days: lessThan7,
    between7And30Days: between7And30,
    moreThan30Days: moreThan30,
    totalAmount,
  });
});

router.get("/dashboard/recent-activity", async (_req, res): Promise<void> => {
  const paidEmis = await db.select().from(emisTable).where(eq(emisTable.status, "paid"));
  paidEmis.sort((a, b) => (b.paidDate ?? "").localeCompare(a.paidDate ?? ""));

  const recent = paidEmis.slice(0, 20);

  const activities = await Promise.all(recent.map(async (e) => {
    const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, e.customerId));
    const agent = e.collectedByAgentId
      ? (await db.select().from(agentsTable).where(eq(agentsTable.id, e.collectedByAgentId)))[0]
      : null;
    return {
      id: e.id,
      type: "payment" as const,
      description: `EMI #${e.emiNumber} collected`,
      customerName: customer?.name ?? "Unknown",
      loanId: customer?.loanId ?? "",
      amount: e.paidAmount ?? e.amount,
      agentName: agent?.name ?? null,
      timestamp: e.paidDate ?? e.updatedAt.toISOString(),
    };
  }));

  res.json(activities);
});

export default router;
