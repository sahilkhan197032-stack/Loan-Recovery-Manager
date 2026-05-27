import { useRoute, Link } from "wouter";
import { useGetCustomer, useListCustomerEmis } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Phone, Calendar, MapPin, User, IndianRupee, FileText } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";

export default function CustomerDetail() {
  const [, params] = useRoute("/customers/:id");
  const id = Number(params?.id);
  
  const { data: customer, isLoading } = useGetCustomer(id, { query: { enabled: !!id } as any });
  const { data: emis } = useListCustomerEmis(id, { query: { enabled: !!id } as any });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
  };

  if (isLoading) return <div>Loading...</div>;
  if (!customer) return <div>Customer not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/customers">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              {customer.name}
              <Badge variant={customer.status === 'active' ? 'default' : customer.status === 'overdue' ? 'destructive' : 'secondary'}>
                {customer.status}
              </Badge>
            </h1>
            <p className="text-muted-foreground font-mono">{customer.loanId}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium leading-none">Mobile</p>
                <p className="text-sm text-muted-foreground">{customer.mobile}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <User className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium leading-none">Father's Name</p>
                <p className="text-sm text-muted-foreground">{customer.fatherName || 'N/A'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium leading-none">Address</p>
                <p className="text-sm text-muted-foreground">{customer.address || 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Loan Overview</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground flex items-center gap-1"><IndianRupee className="h-3 w-3"/> Loan Amount</p>
              <p className="text-xl font-bold">{formatCurrency(customer.loanAmount)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground flex items-center gap-1"><IndianRupee className="h-3 w-3"/> EMI</p>
              <p className="text-xl font-bold">{formatCurrency(customer.emiAmount)}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground flex items-center gap-1"><Calendar className="h-3 w-3"/> Start Date</p>
              <p className="text-sm font-medium">{customer.loanStartDate ? format(new Date(customer.loanStartDate), 'dd MMM yyyy') : 'N/A'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground flex items-center gap-1"><FileText className="h-3 w-3"/> EMIs Paid</p>
              <p className="text-xl font-bold">{customer.paidEmis} / {customer.totalEmis}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>EMI Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>EMI No</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Paid Date</TableHead>
                <TableHead>Agent Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {emis?.map((emi) => (
                <TableRow key={emi.id}>
                  <TableCell className="font-medium">#{emi.emiNumber}</TableCell>
                  <TableCell>{format(new Date(emi.dueDate), 'dd MMM yyyy')}</TableCell>
                  <TableCell>{formatCurrency(emi.amount)}</TableCell>
                  <TableCell>
                    <Badge variant={emi.status === 'paid' ? 'default' : emi.status === 'overdue' ? 'destructive' : 'secondary'}>
                      {emi.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{emi.paidDate ? format(new Date(emi.paidDate), 'dd MMM yyyy') : '-'}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{emi.collectionNote || '-'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
