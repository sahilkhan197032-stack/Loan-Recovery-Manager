import { useRoute, Link } from "wouter";
import { useGetCustomer, useListCustomerEmis } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Phone,
  Calendar,
  MapPin,
  User,
  IndianRupee,
  FileText,
  Edit,
  Image as ImageIcon,
  Hash,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";

const INR = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

function DocThumbnail({ url, label }: { url?: string | null; label: string }) {
  if (!url) {
    return (
      <div className="flex flex-col items-center gap-2 p-4 border-2 border-dashed rounded-lg bg-muted/20 text-muted-foreground">
        <FileText className="h-8 w-8" />
        <p className="text-xs">{label}</p>
        <p className="text-xs italic">Not uploaded</p>
      </div>
    );
  }
  const isImage = url.startsWith("data:image") || /\.(jpg|jpeg|png|gif|webp)$/i.test(url);
  return (
    <div className="flex flex-col gap-2">
      <div className="border rounded-lg overflow-hidden bg-muted/10">
        {isImage ? (
          <img src={url} alt={label} className="w-full h-32 object-contain p-2" />
        ) : (
          <div className="flex items-center gap-2 p-4">
            <FileText className="h-8 w-8 text-primary" />
            <span className="text-sm font-medium">{label}</span>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <a
          href={url}
          download={label.replace(/\s/g, "_")}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-primary underline-offset-2 hover:underline"
        >
          View / Download
        </a>
      </div>
    </div>
  );
}

export default function CustomerDetail() {
  const [, params] = useRoute("/customers/:id");
  const id = Number(params?.id);

  const { data: customer, isLoading } = useGetCustomer(id, { query: { enabled: !!id } as any });
  const { data: emis } = useListCustomerEmis(id, { query: { enabled: !!id } as any });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        Loading customer…
      </div>
    );
  }
  if (!customer) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        Customer not found.
      </div>
    );
  }

  const statusVariant =
    customer.status === "active"
      ? "default"
      : customer.status === "overdue"
      ? "destructive"
      : "secondary";

  return (
    <div className="space-y-6 max-w-5xl">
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
              <Badge variant={statusVariant} className={customer.status === "active" ? "bg-primary" : ""}>
                {customer.status}
              </Badge>
            </h1>
            <p className="text-sm text-muted-foreground font-mono">{customer.loanId}</p>
          </div>
        </div>
        <Button asChild>
          <Link href={`/customers/${id}/edit`}>
            <Edit className="mr-2 h-4 w-4" /> Edit Customer
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1 flex flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-4 w-4" /> Profile Photo
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col items-center justify-center gap-4">
            {customer.photoUrl ? (
              <img
                src={customer.photoUrl}
                alt={customer.name}
                className="h-36 w-36 rounded-full object-cover border-4 border-primary/20 shadow"
              />
            ) : (
              <div className="h-36 w-36 rounded-full bg-primary/10 border-4 border-primary/20 flex items-center justify-center">
                <User className="h-16 w-16 text-primary/40" />
              </div>
            )}
            <div className="text-center">
              <p className="font-semibold text-lg">{customer.name}</p>
              {customer.fatherName && (
                <p className="text-sm text-muted-foreground">S/o {customer.fatherName}</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4" /> Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Full Name</p>
              <p className="font-medium">{customer.name}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Father's Name</p>
              <p className="font-medium">{customer.fatherName || "—"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Phone className="h-3 w-3" /> Mobile Number
              </p>
              <p className="font-medium">{customer.mobile}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Calendar className="h-3 w-3" /> Date of Birth
              </p>
              <p className="font-medium">
                {customer.dob ? format(new Date(customer.dob), "dd MMM yyyy") : "—"}
              </p>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <MapPin className="h-3 w-3" /> Address
              </p>
              <p className="font-medium">{customer.address || "—"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Recovery Agent</p>
              <p className="font-medium">{customer.agentName || "Unassigned"}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <IndianRupee className="h-4 w-4" /> Loan Details
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
          <div className="space-y-1 col-span-2">
            <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              <Hash className="h-3 w-3" /> Loan ID
            </p>
            <p className="font-mono font-semibold text-primary">{customer.loanId}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Loan Amount</p>
            <p className="text-lg font-bold">{INR(customer.loanAmount)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">EMI Amount</p>
            <p className="text-lg font-bold text-primary">{INR(customer.emiAmount)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Start Date</p>
            <p className="font-medium">
              {customer.loanStartDate ? format(new Date(customer.loanStartDate), "dd MMM yyyy") : "—"}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">End Date</p>
            <p className="font-medium">
              {customer.loanEndDate ? format(new Date(customer.loanEndDate), "dd MMM yyyy") : "—"}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Due Day</p>
            <p className="font-medium">
              {customer.emiDueDate ? `${customer.emiDueDate}${["st","nd","rd"][customer.emiDueDate - 1] ?? "th"} of month` : "—"}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Total EMIs</p>
            <p className="font-medium">{customer.totalEmis ?? "—"}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Paid EMIs</p>
            <p className="font-medium text-green-700">{customer.paidEmis ?? 0}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Overdue EMIs</p>
            <p className="font-medium text-destructive">{customer.overdueEmis ?? 0}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <ImageIcon className="h-4 w-4" /> KYC Documents
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <DocThumbnail url={customer.photoUrl} label="Customer Photo" />
          <DocThumbnail url={customer.aadhaarUrl} label="Aadhaar Card" />
          <DocThumbnail url={customer.panUrl} label="PAN Card" />
          <DocThumbnail url={customer.signatureUrl} label="Signature" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">EMI Timeline</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>EMI No.</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Paid Amount</TableHead>
                <TableHead>Paid Date</TableHead>
                <TableHead>Agent Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!emis || emis.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-20 text-muted-foreground">
                    No EMI records found.
                  </TableCell>
                </TableRow>
              ) : (
                emis.map((emi) => (
                  <TableRow key={emi.id}>
                    <TableCell className="font-medium">#{emi.emiNumber}</TableCell>
                    <TableCell>
                      {emi.dueDate ? format(new Date(emi.dueDate), "dd MMM yyyy") : "—"}
                    </TableCell>
                    <TableCell className="text-right">{INR(emi.amount)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          emi.status === "paid"
                            ? "default"
                            : emi.status === "overdue"
                            ? "destructive"
                            : "secondary"
                        }
                        className={emi.status === "paid" ? "bg-primary" : ""}
                      >
                        {emi.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-green-700 font-medium">
                      {emi.paidAmount ? INR(emi.paidAmount) : "—"}
                    </TableCell>
                    <TableCell>
                      {emi.paidDate ? format(new Date(emi.paidDate), "dd MMM yyyy") : "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm max-w-[160px] truncate">
                      {emi.collectionNote || "—"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
