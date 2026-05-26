import { useState } from "react";
import { Link } from "wouter";
import { useListCollections } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";

export default function Collections() {
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const { data: collections, isLoading } = useListCollections({ date });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
  };

  const totalCollected = collections?.reduce((acc, curr) => acc + curr.amount, 0) || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Daily Collections</h1>
      </div>

      <Card>
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg font-medium">Log for {format(new Date(date), 'dd MMMM yyyy')}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">Total: <span className="font-semibold text-primary">{formatCurrency(totalCollected)}</span></p>
            </div>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-auto" />
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Loan ID</TableHead>
                <TableHead>EMI No</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center h-24">Loading...</TableCell></TableRow>
              ) : collections?.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center h-24 text-muted-foreground">No collections for this date.</TableCell></TableRow>
              ) : collections?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="text-muted-foreground text-sm">{format(new Date(item.collectedAt), 'HH:mm')}</TableCell>
                  <TableCell className="font-medium"><Link href={`/customers/${item.customerId}`} className="hover:underline">{item.customerName}</Link></TableCell>
                  <TableCell className="font-mono text-xs">{item.loanId}</TableCell>
                  <TableCell>#{item.emiNumber}</TableCell>
                  <TableCell>{item.agentName || 'Admin'}</TableCell>
                  <TableCell className="text-right font-medium text-primary">{formatCurrency(item.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
