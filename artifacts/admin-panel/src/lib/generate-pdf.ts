import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const INR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadCustomerPDF(customer: Record<string, any>): Promise<void> {
  const doc = new jsPDF();

  // Pre-load photo if available
  let photoDataUrl: string | null = null;
  if (customer.photoUrl) {
    photoDataUrl = await loadImageAsDataUrl(customer.photoUrl);
  }

  // Header bar
  doc.setFillColor(26, 122, 74);
  doc.rect(0, 0, 210, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("AYIJ MICROFINANCE PVT LTD", 105, 11, { align: "center" });
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("Customer Loan Details", 105, 19, { align: "center" });
  doc.setFontSize(8);
  doc.text(`Generated: ${new Date().toLocaleDateString("en-IN")}`, 105, 25, { align: "center" });

  doc.setTextColor(0, 0, 0);
  let y = 36;

  // Loan ID + File Number + Status row
  doc.setFillColor(240, 248, 244);
  doc.rect(14, y, 182, 10, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`Loan ID: ${customer.loanId ?? "—"}`, 18, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(80, 80, 80);
  const fileNum = (customer as any).fileNumber;
  if (fileNum) {
    doc.text(`File No: ${fileNum}`, 105, y + 7, { align: "center" });
  }
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  const statusText = (customer.status ?? "active").toUpperCase();
  const statusColor = customer.status === "active" ? [26, 122, 74] : customer.status === "overdue" ? [220, 38, 38] : [100, 100, 100];
  doc.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
  doc.text(statusText, 192, y + 7, { align: "right" });
  doc.setTextColor(0, 0, 0);
  y += 16;

  // Photo dimensions — passport-style box on right side
  const PHOTO_X = 162;
  const PHOTO_Y = y;
  const PHOTO_W = 34;
  const PHOTO_H = 42;

  // ── Personal Information ──
  doc.setFillColor(230, 230, 230);
  doc.rect(14, y, photoDataUrl ? 144 : 182, 7, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("PERSONAL INFORMATION", 16, y + 5);
  y += 9;

  autoTable(doc, {
    startY: y,
    head: [],
    body: [
      ["Full Name", customer.name ?? "—", "Father's Name", customer.fatherName ?? "—"],
      ["File Number", (customer as any).fileNumber ?? "—", "Mobile", customer.mobile ?? "—"],
      ["Date of Birth", customer.dob ?? "—", "Address", customer.address ?? "—"],
      ["Recovery Agent", customer.agentName ?? "Unassigned", "", ""],
    ],
    theme: "plain",
    tableWidth: photoDataUrl ? 144 : 182,
    margin: { left: 14, right: photoDataUrl ? 52 : 14 },
    columnStyles: {
      0: { cellWidth: 33, fontStyle: "bold", textColor: [80, 80, 80], fontSize: 8 },
      1: { cellWidth: 57, fontSize: 8 },
      2: { cellWidth: 33, fontStyle: "bold", textColor: [80, 80, 80], fontSize: 8 },
      3: { cellWidth: 21, fontSize: 8 },
    },
    styles: { cellPadding: 2.5 },
  });

  // Draw photo after personal info table is laid out
  if (photoDataUrl) {
    // Border rect
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.3);
    doc.rect(PHOTO_X, PHOTO_Y, PHOTO_W, PHOTO_H);
    try {
      doc.addImage(photoDataUrl, PHOTO_X, PHOTO_Y, PHOTO_W, PHOTO_H);
    } catch {
      // If image fails to render, show placeholder text
      doc.setFontSize(7);
      doc.setTextColor(150, 150, 150);
      doc.text("Photo", PHOTO_X + PHOTO_W / 2, PHOTO_Y + PHOTO_H / 2, { align: "center" });
      doc.setTextColor(0, 0, 0);
    }
    // "Photo" label below
    doc.setFontSize(7);
    doc.setTextColor(100, 100, 100);
    doc.text("Customer Photo", PHOTO_X + PHOTO_W / 2, PHOTO_Y + PHOTO_H + 4, { align: "center" });
    doc.setTextColor(0, 0, 0);
  }

  y = (doc as any).lastAutoTable.finalY + 8;

  // ── Device / Product Info (only if any field is present) ──
  if (customer.deviceName || customer.deviceMobile || customer.imeiNumber || customer.cashMemoUrl) {
    doc.setFillColor(230, 230, 230);
    doc.rect(14, y, 182, 7, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("DEVICE / PRODUCT INFORMATION", 16, y + 5);
    y += 9;

    autoTable(doc, {
      startY: y,
      head: [],
      body: [
        ["Device Name", customer.deviceName ?? "—", "Device Mobile", customer.deviceMobile ?? "—"],
        ["IMEI Number", customer.imeiNumber ?? "—", "Cash Memo", customer.cashMemoUrl ? "Uploaded" : "—"],
      ],
      theme: "plain",
      columnStyles: {
        0: { cellWidth: 33, fontStyle: "bold", textColor: [80, 80, 80], fontSize: 8 },
        1: { cellWidth: 57, fontSize: 8 },
        2: { cellWidth: 33, fontStyle: "bold", textColor: [80, 80, 80], fontSize: 8 },
        3: { cellWidth: 57, fontSize: 8 },
      },
      styles: { cellPadding: 2.5 },
    });

    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // ── Loan Details ──
  doc.setFillColor(230, 230, 230);
  doc.rect(14, y, 182, 7, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("LOAN DETAILS", 16, y + 5);
  y += 9;

  autoTable(doc, {
    startY: y,
    head: [],
    body: [
      ["Loan Amount", INR(customer.loanAmount ?? 0), "EMI Amount", INR(customer.emiAmount ?? 0)],
      [
        "Full Amount",
        customer.fullAmount ? INR(customer.fullAmount) : "—",
        "Down Payment",
        customer.downPayment ? INR(customer.downPayment) : "—",
      ],
      ["Start Date", customer.loanStartDate ?? "—", "End Date", customer.loanEndDate ?? "—"],
      [
        "EMI Due Day",
        customer.emiDueDate ? `${ordinal(customer.emiDueDate)} of month` : "—",
        "Total EMIs",
        String(customer.totalEmis ?? "—"),
      ],
    ],
    theme: "plain",
    columnStyles: {
      0: { cellWidth: 33, fontStyle: "bold", textColor: [80, 80, 80], fontSize: 8 },
      1: { cellWidth: 57, fontSize: 8 },
      2: { cellWidth: 33, fontStyle: "bold", textColor: [80, 80, 80], fontSize: 8 },
      3: { cellWidth: 57, fontSize: 8 },
    },
    styles: { cellPadding: 2.5 },
  });

  y = (doc as any).lastAutoTable.finalY + 8;

  // ── EMI Summary ──
  if (customer.totalEmis != null) {
    doc.setFillColor(230, 230, 230);
    doc.rect(14, y, 182, 7, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("EMI SUMMARY", 16, y + 5);
    y += 9;

    autoTable(doc, {
      startY: y,
      head: [],
      body: [
        ["Total EMIs", String(customer.totalEmis ?? 0), "Paid EMIs", String(customer.paidEmis ?? 0)],
        ["Pending EMIs", String(customer.pendingEmis ?? 0), "Overdue EMIs", String(customer.overdueEmis ?? 0)],
      ],
      theme: "plain",
      columnStyles: {
        0: { cellWidth: 33, fontStyle: "bold", textColor: [80, 80, 80], fontSize: 8 },
        1: { cellWidth: 57, fontSize: 8 },
        2: { cellWidth: 33, fontStyle: "bold", textColor: [80, 80, 80], fontSize: 8 },
        3: { cellWidth: 57, fontSize: 8 },
      },
      styles: { cellPadding: 2.5 },
    });
  }

  // Footer
  doc.setFontSize(7);
  doc.setTextColor(150, 150, 150);
  doc.text(
    "This document is system-generated. | Ayij Microfinance Pvt. Ltd.",
    105,
    288,
    { align: "center" }
  );

  const safeName = (customer.name ?? "customer").replace(/[^a-z0-9]/gi, "_");
  doc.save(`${customer.loanId ?? "loan"}-${safeName}.pdf`);
}
