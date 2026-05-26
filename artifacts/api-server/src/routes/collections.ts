import { Router, type IRouter } from "express";
import { db, emisTable, customersTable, agentsTable } from "@workspace/db";
import { eq, and, like } from "drizzle-orm";
import { ListCollectionsQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/collections", async (req, res): Promise<void> => {
  const parsed = ListCollectionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { agentId, date } = parsed.data;

  let emis = await db.select().from(emisTable).where(eq(emisTable.status, "paid"));

  if (agentId) {
    emis = emis.filter(e => e.collectedByAgentId === agentId);
  }
  if (date) {
    emis = emis.filter(e => e.paidDate?.startsWith(date));
  }

  emis.sort((a, b) => (b.paidDate ?? "").localeCompare(a.paidDate ?? ""));

  const result = await Promise.all(emis.map(async (e, idx) => {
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
      collectedAt: e.paidDate ?? e.createdAt.toISOString(),
      agentId: e.collectedByAgentId ?? null,
      agentName: agent?.name ?? null,
      note: e.collectionNote ?? null,
      proofUrl: e.proofUrl ?? null,
    };
  }));

  res.json(result);
});

export default router;
