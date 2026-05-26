import { useListOverdueEmis } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { AlertTriangle } from "lucide-react";

export default function Overdue() {
  const { data: overdue, isLoading } = useListOverdueEmis();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-destructive flex items-center gap-2">
          <AlertTriangle className="h-6 w-6" />
          Overdue EMIs
        </h1>
      </div>

      <Card className="border-destructive/20">
        <CardHeader className="pb-3 border-b">
          <CardTitle className="text-lg font-medium">Critical Attention Required</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Loan ID</TableHead>
                <TableHead>EMI No</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Days Overdue</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center h-24">Loading...</TableCell></TableRow>
              ) : overdue?.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center h-24 text-muted-foreground">No overdue EMIs found. Great job!</TableCell></TableRow>
              ) : overdue?.map((emi) => (
                <TableRow key={emi.id} className="hover:bg-destructive/5">
                  <TableCell className="font-medium"><Link href={`/customers/${emi.customerId}`} className="hover:underline">{emi.customerName}</Link></TableCell>
                  <TableCell className="font-mono text-xs">{emi.loanId}</TableCell>
                  <TableCell>#{emi.emiNumber}</TableCell>
                  <TableCell>{format(new Date(emi.dueDate), 'dd MMM yyyy')}</TableCell>
                  <TableCell>
                    <Badge variant="destructive" className="font-mono">{emi.daysOverdue} days</Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(emi.amount)}</TableCell>
                  <TableCell className="text-sm">{emi.agentName || 'Unassigned'}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/customers/${emi.customerId}`}>Review</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
