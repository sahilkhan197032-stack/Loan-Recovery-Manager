import { Router, type IRouter } from "express";
import { db, paymentMethodsTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";

const router: IRouter = Router();

type PaymentMethodBody = {
  name?: string;
  type?: string;
  qrCode?: string | null;
  isActive?: boolean;
  sortOrder?: number;
};

function parseBody(body: unknown, requireNameType: boolean): { data: PaymentMethodBody } | { error: string } {
  if (!body || typeof body !== "object") return { error: "Invalid body" };
  const b = body as Record<string, unknown>;
  if (requireNameType) {
    if (typeof b.name !== "string" || !b.name.trim()) return { error: "name is required" };
    if (typeof b.type !== "string" || !b.type.trim()) return { error: "type is required" };
  }
  const data: PaymentMethodBody = {};
  if (typeof b.name === "string") data.name = b.name.trim();
  if (typeof b.type === "string") data.type = b.type.trim();
  if (b.qrCode === null || b.qrCode === undefined || typeof b.qrCode === "string") data.qrCode = (b.qrCode as string | null | undefined) ?? null;
  if (typeof b.isActive === "boolean") data.isActive = b.isActive;
  if (typeof b.sortOrder === "number") data.sortOrder = Math.floor(b.sortOrder);
  return { data };
}

router.get("/payment-methods", async (_req, res): Promise<void> => {
  const methods = await db
    .select()
    .from(paymentMethodsTable)
    .where(eq(paymentMethodsTable.isActive, true))
    .orderBy(asc(paymentMethodsTable.sortOrder), asc(paymentMethodsTable.id));
  res.json(methods);
});

router.get("/payment-methods/all", async (req, res): Promise<void> => {
  const role = req.cookies?.session_user_role;
  if (role !== "admin" && role !== "hr") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const methods = await db
    .select()
    .from(paymentMethodsTable)
    .orderBy(asc(paymentMethodsTable.sortOrder), asc(paymentMethodsTable.id));
  res.json(methods);
});

router.post("/payment-methods", async (req, res): Promise<void> => {
  if (req.cookies?.session_user_role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const result = parseBody(req.body, true);
  if ("error" in result) { res.status(400).json({ error: result.error }); return; }
  const { data } = result;
  const [method] = await db
    .insert(paymentMethodsTable)
    .values({
      name: data.name!,
      type: data.type!,
      qrCode: data.qrCode ?? null,
      isActive: data.isActive ?? true,
      sortOrder: data.sortOrder ?? 0,
    })
    .returning();
  res.status(201).json(method);
});

router.patch("/payment-methods/:id", async (req, res): Promise<void> => {
  if (req.cookies?.session_user_role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const result = parseBody(req.body, false);
  if ("error" in result) { res.status(400).json({ error: result.error }); return; }
  const [method] = await db
    .update(paymentMethodsTable)
    .set(result.data)
    .where(eq(paymentMethodsTable.id, id))
    .returning();
  if (!method) { res.status(404).json({ error: "Not found" }); return; }
  res.json(method);
});

router.delete("/payment-methods/:id", async (req, res): Promise<void> => {
  if (req.cookies?.session_user_role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const id = parseInt(req.params.id as string, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(paymentMethodsTable).where(eq(paymentMethodsTable.id, id));
  res.status(204).send();
});

export default router;
