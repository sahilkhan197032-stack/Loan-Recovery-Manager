import { Router, type IRouter } from "express";
import { db, nocTable, customersTable, emisTable, companySettingsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import PDFDocument from "pdfkit";

const router: IRouter = Router();

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
  } catch {
    return dateStr;
  }
}

function formatINR(amount: number): string {
  return "Rs. " + amount.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

function generateCertNumber(id: number): string {
  const year = new Date().getFullYear();
  return `NOC/${year}/${String(id).padStart(5, "0")}`;
}

async function buildNocPdf(noc: typeof nocTable.$inferSelect, company: typeof companySettingsTable.$inferSelect): Promise<Buffer> {
  // ── Fetch logo before entering the PDFDocument Promise ────────
  let logoBuffer: Buffer | null = null;
  if (company.logoUrl) {
    try {
      if (company.logoUrl.startsWith("data:")) {
        const base64Part = company.logoUrl.split(",")[1];
        if (base64Part) logoBuffer = Buffer.from(base64Part, "base64");
      } else if (company.logoUrl.startsWith("http")) {
        const res = await fetch(company.logoUrl);
        if (res.ok) logoBuffer = Buffer.from(await res.arrayBuffer());
      }
    } catch { /* ignore logo errors — PDF still generates without it */ }
  }

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 60, size: "A4" });
    const chunks: Buffer[] = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const green = "#1a7a4a";
    const pageWidth = doc.page.width - 120; // accounting for margins

    // ── Header border ─────────────────────────────────────────────
    doc.rect(40, 40, doc.page.width - 80, doc.page.height - 80).lineWidth(2).strokeColor(green).stroke();
    doc.rect(44, 44, doc.page.width - 88, doc.page.height - 88).lineWidth(0.5).strokeColor(green).stroke();

    // ── Company letterhead ────────────────────────────────────────
    const subLines: string[] = [];
    if (company.address) subLines.push(company.address);
    if (company.mobile) subLines.push(`Ph: ${company.mobile}`);
    if (company.email) subLines.push(`Email: ${company.email}`);
    if (company.cinNumber) subLines.push(`CIN: ${company.cinNumber}`);
    if (company.registrationNumber) subLines.push(`Reg. No.: ${company.registrationNumber}`);

    const headerStartY = 62;
    const logoSize = 64;
    const headerEndY = headerStartY + logoSize + 12; // fixed bottom of header block

    if (logoBuffer) {
      // Logo left + company text right
      const logoX = 65;
      const textX = logoX + logoSize + 14;
      const textW = doc.page.width - textX - 60;
      try {
        doc.image(logoBuffer, logoX, headerStartY, { width: logoSize, height: logoSize, cover: [logoSize, logoSize] });
      } catch { /* skip if image format unreadable */ }
      // Company name
      doc.fontSize(16).fillColor(green).font("Helvetica-Bold")
        .text(company.companyName || "Ayij Microfinance Pvt. Ltd.", textX, headerStartY + 4, { width: textW, lineGap: 0 });
      // Sub-lines at absolute positions — 9px apart, starting just below company name
      if (subLines.length > 0) {
        doc.fontSize(7).fillColor("#444").font("Helvetica");
        subLines.forEach((line, i) => {
          doc.text(line, textX, headerStartY + 24 + i * 8, { width: textW, lineGap: 0 });
        });
      }
    } else {
      // Centered layout (no logo)
      doc.fontSize(18).fillColor(green).font("Helvetica-Bold")
        .text(company.companyName || "Ayij Microfinance Pvt. Ltd.", 60, headerStartY, { align: "center", width: pageWidth, lineGap: 0 });
      if (subLines.length > 0) {
        doc.fontSize(7.5).fillColor("#444").font("Helvetica");
        subLines.forEach((line, i) => {
          doc.text(line, 60, headerStartY + 26 + i * 9, { align: "center", width: pageWidth, lineGap: 0 });
        });
      }
    }

    // Always fix cursor to a consistent position after the header
    doc.y = headerEndY;

    // ── Divider ───────────────────────────────────────────────────
    const divY = doc.y + 6;
    doc.moveTo(60, divY).lineTo(doc.page.width - 60, divY).lineWidth(1.5).strokeColor(green).stroke();

    // ── Title ─────────────────────────────────────────────────────
    doc.moveDown(0.5);
    doc.fontSize(16).fillColor(green).font("Helvetica-Bold")
      .text("NO OBJECTION CERTIFICATE", { align: "center", width: pageWidth, x: 60 } as any);

    doc.fontSize(10).fillColor("#555").font("Helvetica")
      .text(`Certificate No: ${noc.certificateNumber}`, { align: "center", width: pageWidth } as any);

    const issueDate = formatDate(new Date().toISOString().split("T")[0]);
    doc.text(`Date of Issue: ${issueDate}`, { align: "center", width: pageWidth } as any);

    // ── Divider ───────────────────────────────────────────────────
    const div2Y = doc.y + 10;
    doc.moveTo(60, div2Y).lineTo(doc.page.width - 60, div2Y).lineWidth(0.5).strokeColor("#ccc").stroke();
    doc.moveDown(1.2);

    // ── Body text ─────────────────────────────────────────────────
    const customerRef = noc.fatherName
      ? `${noc.customerName} S/o ${noc.fatherName}`
      : noc.customerName;

    doc.fontSize(11).fillColor("#222").font("Helvetica")
      .text(
        `This is to certify that ${customerRef} has successfully repaid the entire loan amount sanctioned under Loan ID: ${noc.loanId} by ${company.companyName || "Ayij Microfinance Pvt. Ltd."}.`,
        60, doc.y, { align: "justify", width: pageWidth }
      );

    doc.moveDown(1);
    doc.text(
      `All Equated Monthly Instalments (EMIs) have been paid in full and there are no outstanding dues, charges, or liabilities against the above-mentioned loan account as of the date of this certificate.`,
      { align: "justify", width: pageWidth }
    );

    // ── Customer Details ──────────────────────────────────────────
    doc.moveDown(1.2);
    doc.fontSize(11).fillColor(green).font("Helvetica-Bold").text("Customer Details", { underline: true });
    doc.moveDown(0.4);

    const col1 = 60;
    const col2 = 260;
    const rowH = 20;
    let rowY = doc.y;

    const customerDetails: [string, string][] = [
      ["Customer Name", noc.customerName],
    ];
    if (noc.fatherName) customerDetails.push(["Father's Name", noc.fatherName]);
    if (noc.customerMobile) customerDetails.push(["Mobile No.", noc.customerMobile]);
    if (noc.customerAddress) customerDetails.push(["Address", noc.customerAddress]);

    doc.fontSize(10).font("Helvetica");
    customerDetails.forEach(([label, value]) => {
      doc.fillColor("#555").text(label, col1, rowY, { width: 180 });
      doc.fillColor("#111").font("Helvetica-Bold").text(`: ${value}`, col2, rowY, { width: pageWidth - 200 });
      doc.font("Helvetica");
      rowY += rowH;
    });
    doc.y = rowY + 4;

    // ── Loan Details table ────────────────────────────────────────
    doc.moveDown(1.2);
    doc.fontSize(11).fillColor(green).font("Helvetica-Bold").text("Loan Details", { underline: true });
    doc.moveDown(0.4);

    const details: [string, string][] = [
      ["Loan ID", noc.loanId],
      ["Loan Amount", formatINR(noc.loanAmount)],
      ["Total EMIs", String(noc.totalEmis)],
      ["Loan Start Date", formatDate(noc.loanStartDate)],
      ["Loan End Date", formatDate(noc.loanEndDate)],
      ["Date of Full Clearance", formatDate(noc.clearedDate)],
    ];

    rowY = doc.y;
    doc.fontSize(10).font("Helvetica");
    details.forEach(([label, value]) => {
      doc.fillColor("#555").text(label, col1, rowY, { width: 180 });
      doc.fillColor("#111").font("Helvetica-Bold").text(`: ${value}`, col2, rowY, { width: pageWidth - 200 });
      doc.font("Helvetica");
      rowY += rowH;
    });

    doc.y = rowY + 10;

    // ── Declaration ───────────────────────────────────────────────
    doc.moveDown(1);
    doc.fontSize(11).fillColor("#222").font("Helvetica")
      .text(
        `${company.companyName || "Ayij Microfinance Pvt. Ltd."} hereby confirms that the loan account bearing Loan ID ${noc.loanId} stands closed with NIL outstanding. This certificate is issued at the request of the borrower for their personal records.`,
        60, doc.y, { align: "justify", width: pageWidth }
      );

    // ── Signature block ───────────────────────────────────────────
    const sigY = doc.page.height - 180;
    doc.moveTo(60, sigY).lineTo(doc.page.width - 60, sigY).lineWidth(0.5).strokeColor("#ccc").stroke();

    const dir1 = company.director1Name || "Director 1";
    const dir2 = company.director2Name || "Director 2";
    const companyLabel = `For ${company.companyName || "Ayij Microfinance Pvt. Ltd."}`;

    // signature lines
    doc.moveTo(80, sigY + 50).lineTo(230, sigY + 50).lineWidth(0.8).strokeColor("#555").stroke();
    doc.moveTo(doc.page.width - 230, sigY + 50).lineTo(doc.page.width - 80, sigY + 50).lineWidth(0.8).strokeColor("#555").stroke();

    doc.fontSize(10).fillColor("#111").font("Helvetica-Bold")
      .text(dir1, 80, sigY + 55, { width: 150, align: "center" });
    doc.fontSize(9).fillColor("#555").font("Helvetica")
      .text("Authorised Signatory", 80, sigY + 70, { width: 150, align: "center" });

    doc.fontSize(10).fillColor("#111").font("Helvetica-Bold")
      .text(dir2, doc.page.width - 230, sigY + 55, { width: 150, align: "center" });
    doc.fontSize(9).fillColor("#555").font("Helvetica")
      .text("Authorised Signatory", doc.page.width - 230, sigY + 70, { width: 150, align: "center" });

    doc.fontSize(9).fillColor(green).font("Helvetica-Bold")
      .text(companyLabel, 60, sigY + 90, { align: "center", width: pageWidth });

    // ── Footer ────────────────────────────────────────────────────
    doc.fontSize(8).fillColor("#888").font("Helvetica")
      .text(
        "This is a system-generated document. No signature is required for electronic copies.",
        60, doc.page.height - 65, { align: "center", width: pageWidth }
      );

    doc.end();
  });
}

// GET /api/customers/:id/noc
router.get("/customers/:id/noc", async (req, res): Promise<void> => {
  const customerId = Number(req.params.id);
  if (!customerId) { res.status(400).json({ error: "Invalid customer id" }); return; }

  const rows = await db.select().from(nocTable).where(eq(nocTable.customerId, customerId));
  if (rows.length === 0) { res.status(404).json({ error: "NOC not found" }); return; }
  res.json(rows[0]);
});

// POST /api/customers/:id/noc  – generate or regenerate
router.post("/customers/:id/noc", async (req, res): Promise<void> => {
  const customerId = Number(req.params.id);
  if (!customerId) { res.status(400).json({ error: "Invalid customer id" }); return; }

  // Must be admin or hr
  const role = req.cookies?.session_user_role;
  if (role !== "admin" && role !== "hr") {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  // Fetch customer
  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, customerId));
  if (!customer) { res.status(404).json({ error: "Customer not found" }); return; }

  // Check all EMIs paid
  const emis = await db.select().from(emisTable).where(eq(emisTable.customerId, customerId));
  if (emis.length === 0) { res.status(400).json({ error: "No EMIs found for this customer" }); return; }
  const allPaid = emis.every((e) => e.status === "paid");
  if (!allPaid) { res.status(400).json({ error: "All EMIs must be paid before generating NOC" }); return; }

  const clearedDate = emis.reduce((latest, e) => {
    if (!e.paidDate) return latest;
    return e.paidDate > latest ? e.paidDate : latest;
  }, "");

  const generatedBy = req.cookies?.session_username ?? null;

  // Upsert NOC
  const existing = await db.select().from(nocTable).where(eq(nocTable.customerId, customerId));

  let noc: typeof nocTable.$inferSelect;
  if (existing.length > 0) {
    const [updated] = await db
      .update(nocTable)
      .set({
        customerName: customer.name,
        fatherName: customer.fatherName ?? null,
        customerMobile: customer.mobile ?? null,
        customerAddress: customer.address ?? null,
        loanId: customer.loanId,
        loanAmount: customer.loanAmount,
        totalEmis: emis.length,
        loanStartDate: customer.loanStartDate,
        loanEndDate: customer.loanEndDate,
        clearedDate,
        generatedAt: new Date(),
        generatedBy,
      })
      .where(eq(nocTable.customerId, customerId))
      .returning();
    noc = updated;
  } else {
    // insert to get auto id, then patch certificate number
    const [inserted] = await db
      .insert(nocTable)
      .values({
        customerId,
        certificateNumber: "TEMP",
        customerName: customer.name,
        fatherName: customer.fatherName ?? null,
        customerMobile: customer.mobile ?? null,
        customerAddress: customer.address ?? null,
        loanId: customer.loanId,
        loanAmount: customer.loanAmount,
        totalEmis: emis.length,
        loanStartDate: customer.loanStartDate,
        loanEndDate: customer.loanEndDate,
        clearedDate,
        generatedBy,
      })
      .returning();
    const certNumber = generateCertNumber(inserted.id);
    const [patched] = await db
      .update(nocTable)
      .set({ certificateNumber: certNumber })
      .where(eq(nocTable.id, inserted.id))
      .returning();
    noc = patched;
  }

  res.json(noc);
});

// GET /api/customers/:id/noc/download
router.get("/customers/:id/noc/download", async (req, res): Promise<void> => {
  const customerId = Number(req.params.id);
  if (!customerId) { res.status(400).json({ error: "Invalid customer id" }); return; }

  const rows = await db.select().from(nocTable).where(eq(nocTable.customerId, customerId));
  if (rows.length === 0) { res.status(404).json({ error: "NOC not generated yet" }); return; }
  const noc = rows[0];

  // Fetch company settings
  const companyRows = await db.select().from(companySettingsTable).where(eq(companySettingsTable.id, 1));
  const company = companyRows[0] ?? { id: 1, companyName: "Ayij Microfinance Pvt. Ltd.", mobile: null, email: null, registrationNumber: null, cinNumber: null, director1Name: null, director2Name: null, address: null, website: null, logoUrl: null, updatedAt: new Date() };

  const pdfBuffer = await buildNocPdf(noc, company);

  const filename = `NOC_${noc.loanId}_${noc.certificateNumber.replace(/\//g, "-")}.pdf`;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Content-Length", pdfBuffer.length);
  res.end(pdfBuffer);
});

export default router;
