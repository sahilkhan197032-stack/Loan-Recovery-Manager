import { Router, type IRouter } from "express";
import { db, companySettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/company-settings", async (_req, res): Promise<void> => {
  const rows = await db.select().from(companySettingsTable).where(eq(companySettingsTable.id, 1));
  if (rows.length === 0) {
    res.json({
      id: 1,
      companyName: "",
      mobile: null,
      email: null,
      registrationNumber: null,
      address: null,
      website: null,
      logoUrl: null,
      updatedAt: new Date().toISOString(),
    });
    return;
  }
  res.json(rows[0]);
});

router.put("/company-settings", async (req, res): Promise<void> => {
  if (req.cookies?.session_user_role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const b = req.body as Record<string, unknown>;
  if (typeof b.companyName !== "string" || !b.companyName.trim()) {
    res.status(400).json({ error: "companyName is required" });
    return;
  }

  const values = {
    id: 1,
    companyName: (b.companyName as string).trim(),
    mobile: typeof b.mobile === "string" ? b.mobile.trim() || null : null,
    email: typeof b.email === "string" ? b.email.trim() || null : null,
    registrationNumber: typeof b.registrationNumber === "string" ? b.registrationNumber.trim() || null : null,
    address: typeof b.address === "string" ? b.address.trim() || null : null,
    website: typeof b.website === "string" ? b.website.trim() || null : null,
    logoUrl: typeof b.logoUrl === "string" ? b.logoUrl.trim() || null : null,
    updatedAt: new Date(),
  };

  const [row] = await db
    .insert(companySettingsTable)
    .values(values)
    .onConflictDoUpdate({
      target: companySettingsTable.id,
      set: {
        companyName: values.companyName,
        mobile: values.mobile,
        email: values.email,
        registrationNumber: values.registrationNumber,
        address: values.address,
        website: values.website,
        logoUrl: values.logoUrl,
        updatedAt: values.updatedAt,
      },
    })
    .returning();
  res.json(row);
});

export default router;
