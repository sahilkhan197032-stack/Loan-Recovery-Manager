import { useState } from "react";
import {
  useGetDailyCollectionReport,
  useListCustomers,
  useGetCustomerStatement,
} from "@workspace/api-client-react";
import type { CustomerStatement, DailyReport } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, FileText, Search, User, Loader2, AlertCircle } from "lucide-react";
import { format } from "date-fns";

const INR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

function exportDailyPDF(report: DailyReport, date: string) {
  const w = window.open("", "_blank", "width=960,height=700");
  if (!w) return;
  w.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Daily Collection Report – ${date}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; padding: 32px; color: #111; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #1a7a4a; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { color: #1a7a4a; font-size: 22px; font-weight: bold; }
    .brand small { display: block; font-size: 13px; font-weight: normal; color: #555; margin-top: 2px; }
    .title { font-size: 18px; font-weight: bold; text-align: right; }
    .date { color: #555; font-size: 13px; text-align: right; margin-top: 4px; }
    .summary { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
    .summary-card { background: #f0f9f4; border: 1px solid #1a7a4a; border-radius: 8px; padding: 16px; }
    .summary-card h4 { font-size: 12px; color: #555; text-transform: uppercase; letter-spacing: .05em; margin-bottom: 6px; }
    .summary-card p { font-size: 28px; font-weight: bold; color: #1a7a4a; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    thead { background: #1a7a4a; color: #fff; }
    th, td { border: 1px solid #ddd; padding: 8px 10px; text-align: left; }
    tr:nth-child(even) { background: #f9f9f9; }
    .footer { margin-top: 32px; font-size: 12px; color: #888; text-align: center; }
    @media print { body { padding: 16px; } button { display: none !important; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">Ayij Microfinance Pvt. Ltd.<small>EMI Recovery Management System</small></div>
    <div>
      <div class="title">Daily Collection Report</div>
      <div class="date">Date: ${format(new Date(date), "dd MMMM yyyy")}</div>
    </div>
  </div>
  <div class="summary">
    <div class="summary-card"><h4>Total Collections</h4><p>${report.totalCollected}</p></div>
    <div class="summary-card"><h4>Total Amount</h4><p>&#8377;${report.totalAmount.toLocaleString("en-IN")}</p></div>
  </div>
  <table>
    <thead>
      <tr><th>#</th><th>Customer</th><th>Loan ID</th><th>EMI No.</th><th>Amount</th><th>Agent</th><th>Collected At</th></tr>
    </thead>
    <tbody>
      ${
        report.collections.length === 0
          ? `<tr><td colspan="7" style="text-align:center;color:#888;">No collections recorded for this date.</td></tr>`
          : report.collections
              .map(
                (c, i) => `<tr>
          <td>${i + 1}</td>
          <td>${c.customerName}</td>
          <td>${c.loanId ?? ""}</td>
          <td>${c.emiNumber ?? "-"}</td>
          <td>&#8377;${Number(c.amount ?? 0).toLocaleString("en-IN")}</td>
          <td>${c.agentName ?? "-"}</td>
          <td>${c.collectedAt ?? "-"}</td>
        </tr>`
              )
              .join("")
      }
    </tbody>
  </table>
  <div class="footer">Generated on ${format(new Date(), "dd MMM yyyy, hh:mm a")} &nbsp;|&nbsp; Ayij Microfinance Pvt. Ltd.</div>
  <script>setTimeout(() => window.print(), 400);</script>
</body>
</html>`);
  w.document.close();
}

function exportStatementPDF(statement: CustomerStatement) {
  const { customer, emis, totalPaid, totalDue, totalPending } = statement;
  const w = window.open("", "_blank", "width=960,height=700");
  if (!w) return;
  const statusColor: Record<string, string> = {
    paid: "#166534",
    overdue: "#991b1b",
    pending: "#92400e",
  };
  w.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Customer Statement – ${customer.name}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; padding: 32px; color: #111; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #1a7a4a; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { color: #1a7a4a; font-size: 22px; font-weight: bold; }
    .brand small { display: block; font-size: 13px; font-weight: normal; color: #555; margin-top: 2px; }
    .title { font-size: 18px; font-weight: bold; text-align: right; }
    .subtitle { color: #555; font-size: 13px; text-align: right; margin-top: 4px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; background: #f0f9f4; border: 1px solid #1a7a4a; border-radius: 8px; padding: 16px; }
    .info-item label { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #555; }
    .info-item p { font-size: 15px; font-weight: 600; color: #111; margin-top: 2px; }
    .summary { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 24px; }
    .summary-card { border-radius: 8px; padding: 14px; border: 1px solid #ddd; }
    .summary-card h4 { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #555; margin-bottom: 4px; }
    .summary-card p { font-size: 22px; font-weight: bold; }
    .paid-card { background: #f0fdf4; border-color: #86efac; }
    .paid-card p { color: #166534; }
    .due-card { background: #fff; }
    .due-card p { color: #111; }
    .pending-card { background: #fffbeb; border-color: #fcd34d; }
    .pending-card p { color: #92400e; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    thead { background: #1a7a4a; color: #fff; }
    th, td { border: 1px solid #ddd; padding: 8px 10px; text-align: left; }
    tr:nth-child(even) { background: #f9f9f9; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 600; }
    .footer { margin-top: 32px; font-size: 12px; color: #888; text-align: center; }
    @media print { body { padding: 16px; } button { display: none !important; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">Ayij Microfinance Pvt. Ltd.<small>EMI Recovery Management System</small></div>
    <div>
      <div class="title">Customer Statement</div>
      <div class="subtitle">Loan ID: ${customer.loanId}</div>
    </div>
  </div>
  <div class="info-grid">
    <div class="info-item"><label>Customer Name</label><p>${customer.name}</p></div>
    <div class="info-item"><label>Mobile</label><p>${customer.mobile}</p></div>
    <div class="info-item"><label>Loan Amount</label><p>&#8377;${Number(customer.loanAmount).toLocaleString("en-IN")}</p></div>
    <div class="info-item"><label>EMI Amount</label><p>&#8377;${Number(customer.emiAmount).toLocaleString("en-IN")}</p></div>
    <div class="info-item"><label>Loan Start</label><p>${customer.loanStartDate ?? "-"}</p></div>
    <div class="info-item"><label>Recovery Agent</label><p>${customer.agentName ?? "-"}</p></div>
  </div>
  <div class="summary">
    <div class="summary-card paid-card"><h4>Total Paid</h4><p>&#8377;${totalPaid.toLocaleString("en-IN")}</p></div>
    <div class="summary-card due-card"><h4>Total Loan Due</h4><p>&#8377;${totalDue.toLocaleString("en-IN")}</p></div>
    <div class="summary-card pending-card"><h4>Outstanding</h4><p>&#8377;${totalPending.toLocaleString("en-IN")}</p></div>
  </div>
  <table>
    <thead>
      <tr><th>EMI #</th><th>Due Date</th><th>Amount</th><th>Status</th><th>Paid Amount</th><th>Paid Date</th></tr>
    </thead>
    <tbody>
      ${emis
        .map(
          (e) => `<tr>
        <td>${e.emiNumber}</td>
        <td>${e.dueDate}</td>
        <td>&#8377;${Number(e.amount).toLocaleString("en-IN")}</td>
        <td><span class="badge" style="background:${statusColor[e.status] ?? "#555"}22;color:${statusColor[e.status] ?? "#555"}">${e.status.toUpperCase()}</span></td>
        <td>${e.paidAmount ? "&#8377;" + Number(e.paidAmount).toLocaleString("en-IN") : "-"}</td>
        <td>${e.paidDate ?? "-"}</td>
      </tr>`
        )
        .join("")}
    </tbody>
  </table>
  <div class="footer">Generated on ${format(new Date(), "dd MMM yyyy, hh:mm a")} &nbsp;|&nbsp; Ayij Microfinance Pvt. Ltd.</div>
  <script>setTimeout(() => window.print(), 400);</script>
</body>
</html>`);
  w.document.close();
}

export default function Reports() {
  const [date, setDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const { data: report, isLoading } = useGetDailyCollectionReport({ date });

  const [statementInput, setStatementInput] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  const { data: searchResults, isLoading: searchLoading } = useListCustomers(
    submittedQuery ? { search: submittedQuery } : undefined
  );

  const { data: statement, isLoading: statementLoading } = useGetCustomerStatement(
    selectedCustomerId ?? 0,
    { query: { enabled: !!selectedCustomerId } as any }
  );

  const handleSearch = () => {
    const trimmed = statementInput.trim();
    if (!trimmed) return;
    setSelectedCustomerId(null);
    setSubmittedQuery(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <FileText className="h-5 w-5" /> Daily Report
              </span>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-auto h-8 text-sm"
              />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading...
              </div>
            ) : report ? (
              <>
                <div className="grid grid-cols-2 gap-4 border rounded-lg p-4 bg-muted/30">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Collections</p>
                    <p className="text-2xl font-bold">{report.totalCollected}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Amount</p>
                    <p className="text-2xl font-bold text-primary">{INR(report.totalAmount)}</p>
                  </div>
                </div>
                {report.collections.length > 0 && (
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="text-left p-2 font-medium">Customer</th>
                          <th className="text-left p-2 font-medium">EMI #</th>
                          <th className="text-right p-2 font-medium">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.collections.map((c, i) => (
                          <tr key={i} className="border-t">
                            <td className="p-2">{c.customerName}</td>
                            <td className="p-2 text-muted-foreground">{c.emiNumber ?? "-"}</td>
                            <td className="p-2 text-right font-medium">{INR(Number(c.amount ?? 0))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <Button className="w-full" variant="outline" onClick={() => exportDailyPDF(report, date)}>
                  <Download className="mr-2 h-4 w-4" /> Export PDF
                </Button>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No data for this date.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" /> Customer Statement
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Search by customer name, loan ID (e.g. AYIJ-100001), or mobile number.
            </p>
            <div className="flex gap-2">
              <Input
                placeholder="Name, Loan ID or Mobile..."
                value={statementInput}
                onChange={(e) => setStatementInput(e.target.value)}
                onKeyDown={handleKeyDown}
              />
              <Button onClick={handleSearch} disabled={searchLoading}>
                {searchLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              </Button>
            </div>

            {submittedQuery && !searchLoading && searchResults !== undefined && (
              <>
                {searchResults.length === 0 && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground border rounded-lg p-3">
                    <AlertCircle className="h-4 w-4" /> No customers found for "{submittedQuery}"
                  </div>
                )}
                {searchResults.length > 0 && !selectedCustomerId && (
                  <div className="border rounded-lg divide-y">
                    {searchResults.map((c) => (
                      <button
                        key={c.id}
                        className="w-full flex items-center justify-between p-3 hover:bg-muted/50 text-left transition-colors"
                        onClick={() => setSelectedCustomerId(c.id)}
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <User className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">{c.name}</p>
                            <p className="text-xs text-muted-foreground">{c.loanId} · {c.mobile}</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs">{c.status}</Badge>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {selectedCustomerId && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <User className="h-5 w-5" />
                {statementLoading ? "Loading statement…" : statement ? `${statement.customer.name} — Statement` : "Statement"}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => { setSelectedCustomerId(null); }}>
                  ← Back to Search
                </Button>
                {statement && (
                  <Button size="sm" onClick={() => exportStatementPDF(statement)}>
                    <Download className="mr-2 h-4 w-4" /> Export PDF
                  </Button>
                )}
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statementLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-8 justify-center">
                <Loader2 className="h-5 w-5 animate-spin" /> Generating statement…
              </div>
            ) : statement ? (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 border rounded-lg p-4 bg-muted/20">
                  <div>
                    <p className="text-xs text-muted-foreground">Loan ID</p>
                    <p className="font-semibold text-sm">{statement.customer.loanId}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Mobile</p>
                    <p className="font-semibold text-sm">{statement.customer.mobile}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Loan Amount</p>
                    <p className="font-semibold text-sm">{INR(Number(statement.customer.loanAmount))}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">EMI Amount</p>
                    <p className="font-semibold text-sm">{INR(Number(statement.customer.emiAmount))}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Agent</p>
                    <p className="font-semibold text-sm">{statement.customer.agentName ?? "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Status</p>
                    <Badge variant="outline" className="capitalize">{statement.customer.status}</Badge>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="border rounded-lg p-4 bg-green-50 dark:bg-green-950/20 border-green-200">
                    <p className="text-xs text-muted-foreground">Total Paid</p>
                    <p className="text-xl font-bold text-green-700">{INR(statement.totalPaid)}</p>
                  </div>
                  <div className="border rounded-lg p-4">
                    <p className="text-xs text-muted-foreground">Total Loan</p>
                    <p className="text-xl font-bold">{INR(statement.totalDue)}</p>
                  </div>
                  <div className="border rounded-lg p-4 bg-amber-50 dark:bg-amber-950/20 border-amber-200">
                    <p className="text-xs text-muted-foreground">Outstanding</p>
                    <p className="text-xl font-bold text-amber-700">{INR(statement.totalPending)}</p>
                  </div>
                </div>

                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left p-3 font-medium">EMI #</th>
                        <th className="text-left p-3 font-medium">Due Date</th>
                        <th className="text-right p-3 font-medium">Amount</th>
                        <th className="text-center p-3 font-medium">Status</th>
                        <th className="text-right p-3 font-medium">Paid Amount</th>
                        <th className="text-left p-3 font-medium">Paid Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {statement.emis.map((e) => (
                        <tr key={e.id} className="border-t">
                          <td className="p-3 font-medium">{e.emiNumber}</td>
                          <td className="p-3 text-muted-foreground">{e.dueDate}</td>
                          <td className="p-3 text-right">{INR(Number(e.amount))}</td>
                          <td className="p-3 text-center">
                            <Badge
                              variant={e.status === "paid" ? "default" : e.status === "overdue" ? "destructive" : "secondary"}
                              className="text-xs capitalize"
                            >
                              {e.status}
                            </Badge>
                          </td>
                          <td className="p-3 text-right text-green-700 font-medium">
                            {e.paidAmount ? INR(Number(e.paidAmount)) : "—"}
                          </td>
                          <td className="p-3 text-muted-foreground">{e.paidDate ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Failed to load statement.</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
