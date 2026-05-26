import { useState } from "react";
import { useGetDailyCollectionReport } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Download, FileText } from "lucide-react";
import { format } from "date-fns";

export default function Reports() {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const { data: report, isLoading } = useGetDailyCollectionReport({ date });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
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
              <span className="flex items-center gap-2"><FileText className="h-5 w-5" /> Daily Report</span>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-auto h-8 text-sm" />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? <div>Loading...</div> : report && (
              <>
                <div className="grid grid-cols-2 gap-4 border rounded-lg p-4 bg-muted/30">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Collections</p>
                    <p className="text-2xl font-bold">{report.totalCollected}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Amount</p>
                    <p className="text-2xl font-bold text-primary">{formatCurrency(report.totalAmount)}</p>
                  </div>
                </div>
                <Button className="w-full" variant="outline">
                  <Download className="mr-2 h-4 w-4" /> Export CSV
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> Customer Statement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">Generate a complete statement for a specific customer, including all paid and pending EMIs.</p>
            <div className="flex gap-2">
              <Input placeholder="Enter Loan ID or Customer ID" />
              <Button variant="secondary">Search</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
