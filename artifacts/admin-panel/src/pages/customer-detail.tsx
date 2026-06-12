import { useState, useRef } from "react";
import { useRoute, Link, useLocation } from "wouter";
import { useGetCustomer, useListCustomerEmis, useMarkEmiPaid, useMarkEmiUnpaid, useDeleteCustomer, useGetCustomerNoc, useGenerateCustomerNoc, useGetCompanySettings, useUpdateCompanySettings } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  ArrowLeft, Phone, Calendar, MapPin, User, IndianRupee, FileText, Edit,
  Image as ImageIcon, Hash, Smartphone, Cpu, Download, CheckCircle2,
  XCircle, MessageCircle, MessageSquare, PhoneCall, Trash2, AlertTriangle,
  ShieldCheck, Award, Building2, Pencil, X as XIcon, Save,
} from "lucide-react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";
import { downloadCustomerPDF } from "@/lib/generate-pdf";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const INR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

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
        <a href={url} download={label.replace(/\s/g, "_")} target="_blank" rel="noopener noreferrer"
          className="text-xs text-primary underline-offset-2 hover:underline">View / Download</a>
      </div>
    </div>
  );
}

export default function CustomerDetail() {
  const [, params] = useRoute("/customers/:id");
  const id = Number(params?.id);
  const { user } = useAuth();
  const { toast } = useToast();

  const isAdminOrHr = user?.role === "admin" || (user?.role as string) === "hr";
  const isAdmin = user?.role === "admin";
  const [, navigate] = useLocation();

  const { data: customer, isLoading, refetch: refetchCustomer } = useGetCustomer(id, { query: { enabled: !!id } as any });
  const { data: emis, refetch: refetchEmis } = useListCustomerEmis(id, { query: { enabled: !!id } as any });

  const markPaidMutation = useMarkEmiPaid();
  const markUnpaidMutation = useMarkEmiUnpaid();
  const deleteCustomerMutation = useDeleteCustomer();
  const generateNocMutation = useGenerateCustomerNoc();

  const { data: noc, refetch: refetchNoc } = useGetCustomerNoc(id, {
    query: { enabled: !!id, retry: false } as any,
  });

  const [markPaidEmi, setMarkPaidEmi] = useState<{ id: number; amount: number } | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [paidAmount, setPaidAmount] = useState("");
  const [paidNote, setPaidNote] = useState("");

  // Company info for NOC
  const { data: company, refetch: refetchCompany } = useGetCompanySettings({ query: { enabled: isAdminOrHr } as any });
  const updateCompanyMutation = useUpdateCompanySettings();
  const [showCompanyEdit, setShowCompanyEdit] = useState(false);
  const [companyForm, setCompanyForm] = useState({
    address: "", mobile: "", email: "", cinNumber: "", registrationNumber: "", logoUrl: "",
  });
  const companyLogoRef = useRef<HTMLInputElement>(null);

  const openCompanyEdit = () => {
    setCompanyForm({
      address: company?.address ?? "",
      mobile: company?.mobile ?? "",
      email: company?.email ?? "",
      cinNumber: company?.cinNumber ?? "",
      registrationNumber: company?.registrationNumber ?? "",
      logoUrl: company?.logoUrl ?? "",
    });
    setShowCompanyEdit(true);
  };

  const handleSaveCompany = () => {
    updateCompanyMutation.mutate(
      {
        data: {
          companyName: company?.companyName ?? "Ayij Microfinance Pvt. Ltd.",
          address: companyForm.address || undefined,
          mobile: companyForm.mobile || undefined,
          email: companyForm.email || undefined,
          cinNumber: companyForm.cinNumber || undefined,
          registrationNumber: companyForm.registrationNumber || undefined,
          logoUrl: companyForm.logoUrl || undefined,
          director1Name: company?.director1Name ?? undefined,
          director2Name: company?.director2Name ?? undefined,
          website: company?.website ?? undefined,
        },
      },
      {
        onSuccess: () => {
          toast({ title: "Company info saved" });
          refetchCompany();
          setShowCompanyEdit(false);
        },
        onError: () => {
          toast({ variant: "destructive", title: "Failed to save company info" });
        },
      }
    );
  };

  const handleMarkPaid = () => {
    if (!markPaidEmi) return;
    const amount = parseFloat(paidAmount);
    if (!amount || amount <= 0) {
      toast({ variant: "destructive", title: "Enter valid paid amount" });
      return;
    }
    markPaidMutation.mutate(
      {
        id: markPaidEmi.id,
        data: {
          paidAmount: amount,
          paidDate: new Date().toISOString().split("T")[0],
          collectionNote: paidNote || undefined,
        },
      },
      {
        onSuccess: () => {
          toast({ title: "EMI marked as paid" });
          setMarkPaidEmi(null);
          setPaidAmount("");
          setPaidNote("");
          refetchCustomer();
          refetchEmis();
          queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to mark EMI as paid." });
        },
      }
    );
  };

  const handleGenerateNoc = () => {
    generateNocMutation.mutate(
      { id },
      {
        onSuccess: () => {
          toast({ title: "NOC generated successfully" });
          refetchNoc();
        },
        onError: () => {
          toast({ variant: "destructive", title: "Failed to generate NOC" });
        },
      }
    );
  };

  const handleDownloadNoc = () => {
    window.open(`/api/customers/${id}/noc/download`, "_blank");
  };

  const handleMarkUnpaid = (emiId: number) => {
    markUnpaidMutation.mutate(
      { id: emiId },
      {
        onSuccess: () => {
          toast({ title: "EMI marked as unpaid" });
          refetchCustomer();
          refetchEmis();
          queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to mark EMI as unpaid." });
        },
      }
    );
  };

  const handleDeleteCustomer = async () => {
    try {
      await deleteCustomerMutation.mutateAsync({ id });
      toast({ title: "Customer deleted", description: "Customer and all EMI records have been removed." });
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      navigate("/customers");
    } catch (err: any) {
      const msg = err?.response?.data?.error ?? err?.message ?? "Failed to delete customer.";
      toast({ variant: "destructive", title: "Cannot delete", description: msg });
      setConfirmDeleteOpen(false);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading customer…</div>;
  }
  if (!customer) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Customer not found.</div>;
  }

  const allEmisPaid = emis && emis.length > 0 && emis.every((e) => e.status === "paid");

  const statusVariant =
    customer.status === "active" ? "default" : customer.status === "overdue" ? "destructive" : "secondary";

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/customers"><ArrowLeft className="h-4 w-4" /></Link>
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
        <div className="flex items-center gap-2">
          {isAdminOrHr && (
            <Button variant="outline" onClick={() => void downloadCustomerPDF(customer as Record<string, any>)}>
              <Download className="mr-2 h-4 w-4" /> Download PDF
            </Button>
          )}
          <Button asChild>
            <Link href={`/customers/${id}/edit`}>
              <Edit className="mr-2 h-4 w-4" /> Edit
            </Link>
          </Button>
          {isAdmin && (
            <Button
              variant="destructive"
              onClick={() => setConfirmDeleteOpen(true)}
              disabled={!allEmisPaid}
              title={!allEmisPaid ? "All EMIs must be paid before deleting" : "Delete customer"}
            >
              <Trash2 className="mr-2 h-4 w-4" /> Delete
            </Button>
          )}
        </div>
      </div>

      {/* Quick Contact Actions */}
      {customer.mobile && (() => {
        const mobile = customer.mobile.replace(/\D/g, "");
        const overdueCount = (emis ?? []).filter((e) => e.status === "overdue").length;
        const reminderMsg = overdueCount > 0
          ? `Dear ${customer.name}, you have ${overdueCount} overdue EMI(s) on your loan (${customer.loanId}). Please clear your dues. — Ayij Microfinance`
          : `Dear ${customer.name}, your next EMI of ₹${Number(customer.emiAmount).toLocaleString("en-IN")} for loan ${customer.loanId} is due soon. — Ayij Microfinance`;
        const waUrl = `https://wa.me/91${mobile}?text=${encodeURIComponent(reminderMsg)}`;
        const smsUrl = `sms:${mobile}?body=${encodeURIComponent(reminderMsg)}`;
        const telUrl = `tel:${customer.mobile}`;
        return (
          <div className="flex flex-wrap gap-3">
            <a href={telUrl}>
              <Button variant="outline" className="gap-2 border-primary/30 text-primary hover:bg-primary/5">
                <PhoneCall className="h-4 w-4" /> Call {customer.mobile}
              </Button>
            </a>
            <a href={waUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" className="gap-2 border-green-500/40 text-green-700 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-950/30">
                <MessageCircle className="h-4 w-4" /> WhatsApp Reminder
              </Button>
            </a>
            <a href={smsUrl}>
              <Button variant="outline" className="gap-2 border-blue-500/40 text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/30">
                <MessageSquare className="h-4 w-4" /> SMS Reminder
              </Button>
            </a>
          </div>
        );
      })()}

      {/* Profile + Personal Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1 flex flex-col">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><User className="h-4 w-4" /> Profile Photo</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col items-center justify-center gap-4">
            {customer.photoUrl ? (
              <img src={customer.photoUrl} alt={customer.name} className="h-36 w-36 rounded-full object-cover border-4 border-primary/20 shadow" />
            ) : (
              <div className="h-36 w-36 rounded-full bg-primary/10 border-4 border-primary/20 flex items-center justify-center">
                <User className="h-16 w-16 text-primary/40" />
              </div>
            )}
            <div className="text-center">
              <p className="font-semibold text-lg">{customer.name}</p>
              {customer.fatherName && <p className="text-sm text-muted-foreground">S/o {customer.fatherName}</p>}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><FileText className="h-4 w-4" /> Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Full Name</p>
              <p className="font-medium">{customer.name}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">File Number</p>
              <p className="font-medium font-mono">{(customer as any).fileNumber || "—"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Father's Name</p>
              <p className="font-medium">{customer.fatherName || "—"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Phone className="h-3 w-3" /> Mobile
              </p>
              <p className="font-medium">{customer.mobile}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Calendar className="h-3 w-3" /> Date of Birth
              </p>
              <p className="font-medium">{customer.dob ? format(new Date(customer.dob), "dd MMM yyyy") : "—"}</p>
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
            {(customer as any).fileNumber && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <Hash className="h-3 w-3" /> File Number
                </p>
                <p className="font-medium font-mono">{(customer as any).fileNumber}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Device / Product Info */}
      {((customer as any).deviceName || (customer as any).deviceMobile || (customer as any).imeiNumber) && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2"><Smartphone className="h-4 w-4" /> Device / Product Information</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Device Name</p>
              <p className="font-medium">{(customer as any).deviceName || "—"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Phone className="h-3 w-3" /> Device Mobile
              </p>
              <p className="font-medium">{(customer as any).deviceMobile || "—"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Cpu className="h-3 w-3" /> IMEI Number
              </p>
              <p className="font-mono font-medium text-sm">{(customer as any).imeiNumber || "—"}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Cash Memo</p>
              {(customer as any).cashMemoUrl ? (
                <a href={(customer as any).cashMemoUrl} download="cash_memo" target="_blank" rel="noopener noreferrer"
                  className="text-sm text-primary underline-offset-2 hover:underline flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5" /> View Memo
                </a>
              ) : (
                <p className="font-medium">—</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loan Details */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><IndianRupee className="h-4 w-4" /> Loan Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          <div className="space-y-1 col-span-2">
            <p className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1"><Hash className="h-3 w-3" /> Loan ID</p>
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
          {(customer as any).fullAmount && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Full Amount</p>
              <p className="font-bold">{INR((customer as any).fullAmount)}</p>
            </div>
          )}
          {(customer as any).downPayment && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Down Payment</p>
              <p className="font-bold text-green-700">{INR((customer as any).downPayment)}</p>
            </div>
          )}
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Start Date</p>
            <p className="font-medium">{customer.loanStartDate ? format(new Date(customer.loanStartDate), "dd MMM yyyy") : "—"}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">End Date</p>
            <p className="font-medium">{customer.loanEndDate ? format(new Date(customer.loanEndDate), "dd MMM yyyy") : "—"}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Total EMIs</p>
            <p className="font-medium">{customer.totalEmis ?? "—"}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Paid</p>
            <p className="font-medium text-green-700">{customer.paidEmis ?? 0}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Overdue</p>
            <p className="font-medium text-destructive">{customer.overdueEmis ?? 0}</p>
          </div>
        </CardContent>
      </Card>

      {/* KYC Documents */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><ImageIcon className="h-4 w-4" /> KYC Documents</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <DocThumbnail url={customer.photoUrl} label="Customer Photo" />
          <DocThumbnail url={customer.aadhaarUrl} label="Aadhaar Card" />
          <DocThumbnail url={customer.panUrl} label="PAN Card" />
          <DocThumbnail url={customer.signatureUrl} label="Signature" />
        </CardContent>
      </Card>

      {/* EMI Timeline */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">EMI Timeline</CardTitle>
            {isAdminOrHr && (
              <p className="text-xs text-muted-foreground">Click ✓ to mark an EMI as paid</p>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>EMI No.</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Paid Amt</TableHead>
                <TableHead>Paid Date</TableHead>
                <TableHead>Note</TableHead>
                {isAdminOrHr && <TableHead className="text-center">Action</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {!emis || emis.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={isAdminOrHr ? 8 : 7} className="text-center h-20 text-muted-foreground">No EMI records found.</TableCell>
                </TableRow>
              ) : (
                emis.map((emi) => (
                  <TableRow key={emi.id}>
                    <TableCell className="font-medium">#{emi.emiNumber}</TableCell>
                    <TableCell>{emi.dueDate ? format(new Date(emi.dueDate), "dd MMM yyyy") : "—"}</TableCell>
                    <TableCell className="text-right">{INR(emi.amount)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={emi.status === "paid" ? "default" : emi.status === "overdue" ? "destructive" : "secondary"}
                        className={emi.status === "paid" ? "bg-primary" : ""}
                      >
                        {emi.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-green-700 font-medium">
                      {emi.paidAmount ? INR(emi.paidAmount) : "—"}
                    </TableCell>
                    <TableCell>{emi.paidDate ? format(new Date(emi.paidDate), "dd MMM yyyy") : "—"}</TableCell>
                    <TableCell className="text-muted-foreground text-sm max-w-[120px] truncate">
                      {emi.collectionNote || "—"}
                    </TableCell>
                    {isAdminOrHr && (
                      <TableCell className="text-center">
                        {emi.status !== "paid" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                            title="Mark as Paid"
                            onClick={() => { setMarkPaidEmi({ id: emi.id, amount: emi.amount }); setPaidAmount(String(emi.amount)); setPaidNote(""); }}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                            title="Mark as Unpaid"
                            onClick={() => handleMarkUnpaid(emi.id)}
                          >
                            <XCircle className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* NOC Card — always visible to admin/HR */}
      {isAdminOrHr && (
        <Card className={`border-2 ${
          noc
            ? "border-primary/30 bg-primary/5"
            : allEmisPaid
              ? "border-amber-400/40 bg-amber-50/50 dark:bg-amber-950/20"
              : "border-muted bg-muted/20"
        }`}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              {noc ? (
                <><ShieldCheck className="h-5 w-5 text-primary" /> No Objection Certificate (NOC)</>
              ) : allEmisPaid ? (
                <><Award className="h-5 w-5 text-amber-600" /> Loan Cleared — NOC Ready to Generate</>
              ) : (
                <><ShieldCheck className="h-5 w-5 text-muted-foreground" /> No Objection Certificate (NOC)</>
              )}
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              A <span className="font-medium text-foreground">No Objection Certificate (NOC)</span> is an official document issued by {company?.companyName || "Ayij Microfinance Pvt. Ltd."} confirming that the borrower has fully repaid the loan with no outstanding dues or liabilities.
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* ── Company Letterhead Info ── */}
            <div className="rounded-lg border border-dashed border-primary/30 bg-primary/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                  <Building2 className="h-4 w-4" /> Company Info on NOC Letter
                </div>
                {!showCompanyEdit && (
                  <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={openCompanyEdit}>
                    <Pencil className="h-3 w-3" /> Edit
                  </Button>
                )}
              </div>

              {!showCompanyEdit ? (
                <div className="flex gap-4 items-start">
                  {company?.logoUrl ? (
                    <img src={company.logoUrl} alt="Logo" className="h-12 w-12 object-contain rounded border bg-white p-1 shrink-0" />
                  ) : (
                    <div className="h-12 w-12 rounded border border-dashed flex items-center justify-center bg-muted/30 shrink-0">
                      <ImageIcon className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                  <div className="space-y-0.5 text-xs min-w-0">
                    <p className="font-semibold text-sm text-foreground truncate">{company?.companyName || "Ayij Microfinance Pvt. Ltd."}</p>
                    <p className={company?.address ? "text-muted-foreground" : "text-muted-foreground/40 italic"}>
                      {company?.address || "Address not set"}
                    </p>
                    <p className={company?.mobile ? "text-muted-foreground" : "text-muted-foreground/40 italic"}>
                      {company?.mobile ? `Ph: ${company.mobile}` : "Mobile not set"}
                    </p>
                    <p className={company?.email ? "text-muted-foreground" : "text-muted-foreground/40 italic"}>
                      {company?.email ? `Email: ${company.email}` : "Email not set"}
                    </p>
                    <p className={company?.cinNumber ? "text-muted-foreground" : "text-muted-foreground/40 italic"}>
                      {company?.cinNumber ? `CIN: ${company.cinNumber}` : "CIN not set"}
                    </p>
                    <p className={company?.registrationNumber ? "text-muted-foreground" : "text-muted-foreground/40 italic"}>
                      {company?.registrationNumber ? `Reg. No.: ${company.registrationNumber}` : "Registration No. not set"}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Logo upload */}
                  <div className="flex items-center gap-3">
                    {companyForm.logoUrl ? (
                      <img src={companyForm.logoUrl} alt="Logo preview" className="h-14 w-14 object-contain rounded border bg-white p-1 shrink-0" />
                    ) : (
                      <div className="h-14 w-14 rounded border border-dashed flex items-center justify-center bg-muted/30 shrink-0">
                        <ImageIcon className="h-6 w-6 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex flex-col gap-1.5">
                      <Button type="button" size="sm" variant="outline" className="h-7 text-xs gap-1"
                        onClick={() => companyLogoRef.current?.click()}>
                        <ImageIcon className="h-3 w-3" /> {companyForm.logoUrl ? "Change Logo" : "Upload Logo"}
                      </Button>
                      {companyForm.logoUrl && (
                        <Button type="button" size="sm" variant="ghost" className="h-7 text-xs text-destructive gap-1"
                          onClick={() => setCompanyForm(f => ({ ...f, logoUrl: "" }))}>
                          <XIcon className="h-3 w-3" /> Remove
                        </Button>
                      )}
                      <input ref={companyLogoRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 2 * 1024 * 1024) { toast({ variant: "destructive", title: "Logo must be under 2MB" }); return; }
                          const reader = new FileReader();
                          reader.onload = () => setCompanyForm(f => ({ ...f, logoUrl: reader.result as string }));
                          reader.readAsDataURL(file);
                        }} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {/* Address — full width */}
                    <div className="sm:col-span-2 space-y-1">
                      <Label className="text-xs">Company Address</Label>
                      <Input className="h-8 text-sm" placeholder="e.g. 123 Main Street, City, State – 400001"
                        value={companyForm.address}
                        onChange={(e) => setCompanyForm(f => ({ ...f, address: e.target.value }))} />
                    </div>

                    {/* Mobile */}
                    <div className="space-y-1">
                      <Label className="text-xs">Phone / Mobile No.</Label>
                      <Input className="h-8 text-sm" placeholder="+91 98765 43210"
                        value={companyForm.mobile}
                        onChange={(e) => setCompanyForm(f => ({ ...f, mobile: e.target.value }))} />
                    </div>

                    {/* Email */}
                    <div className="space-y-1">
                      <Label className="text-xs">Email ID</Label>
                      <Input className="h-8 text-sm" type="email" placeholder="info@company.com"
                        value={companyForm.email}
                        onChange={(e) => setCompanyForm(f => ({ ...f, email: e.target.value }))} />
                    </div>

                    {/* CIN */}
                    <div className="space-y-1">
                      <Label className="text-xs">CIN Number</Label>
                      <Input className="h-8 text-sm" placeholder="e.g. U65929MH2020PTC123456"
                        value={companyForm.cinNumber}
                        onChange={(e) => setCompanyForm(f => ({ ...f, cinNumber: e.target.value }))} />
                    </div>

                    {/* Registration No. */}
                    <div className="space-y-1">
                      <Label className="text-xs">Registration Number</Label>
                      <Input className="h-8 text-sm" placeholder="e.g. MH-12345"
                        value={companyForm.registrationNumber}
                        onChange={(e) => setCompanyForm(f => ({ ...f, registrationNumber: e.target.value }))} />
                    </div>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <Button size="sm" className="h-8 gap-1.5 bg-primary hover:bg-primary/90"
                      onClick={handleSaveCompany} disabled={updateCompanyMutation.isPending}>
                      <Save className="h-3.5 w-3.5" /> {updateCompanyMutation.isPending ? "Saving…" : "Save"}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-8 gap-1.5"
                      onClick={() => setShowCompanyEdit(false)}>
                      <XIcon className="h-3.5 w-3.5" /> Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* ── NOC Status ── */}
            {noc ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Certificate No.</p>
                    <p className="font-mono font-semibold text-sm">{noc.certificateNumber}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Generated On</p>
                    <p className="font-medium text-sm">{format(new Date(noc.generatedAt), "dd MMM yyyy, hh:mm a")}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Cleared Date</p>
                    <p className="font-medium text-sm">{noc.clearedDate ? format(new Date(noc.clearedDate), "dd MMM yyyy") : "—"}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Loan Amount</p>
                    <p className="font-medium text-sm">{INR(noc.loanAmount)}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Total EMIs</p>
                    <p className="font-medium text-sm">{noc.totalEmis}</p>
                  </div>
                  {noc.generatedBy && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Generated By</p>
                      <p className="font-medium text-sm">{noc.generatedBy}</p>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Button onClick={handleDownloadNoc} className="bg-primary hover:bg-primary/90 gap-2">
                    <Download className="h-4 w-4" /> Download NOC PDF
                  </Button>
                  <Button variant="outline" onClick={handleGenerateNoc} disabled={generateNocMutation.isPending} className="gap-2">
                    <ShieldCheck className="h-4 w-4" />
                    {generateNocMutation.isPending ? "Regenerating…" : "Regenerate NOC"}
                  </Button>
                </div>
              </div>
            ) : allEmisPaid ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  All {emis?.length ?? 0} EMIs have been paid. Generate the NOC certificate to issue to the customer as proof of full loan repayment.
                </p>
                <Button onClick={handleGenerateNoc} disabled={generateNocMutation.isPending} className="gap-2 bg-primary hover:bg-primary/90">
                  <ShieldCheck className="h-4 w-4" />
                  {generateNocMutation.isPending ? "Generating…" : "Generate NOC"}
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  NOC can be generated once all EMIs are cleared.{" "}
                  <span className="font-medium text-foreground">
                    {emis?.filter((e) => e.status === "paid").length ?? 0} of {emis?.length ?? 0} EMIs paid.
                  </span>
                </p>
                <Button disabled className="gap-2 opacity-50 cursor-not-allowed">
                  <ShieldCheck className="h-4 w-4" /> Generate NOC
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Mark Paid Dialog */}
      <Dialog open={!!markPaidEmi} onOpenChange={(open) => { if (!open) { setMarkPaidEmi(null); setPaidAmount(""); setPaidNote(""); } }}>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle className="text-green-700 flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" /> Mark EMI as Paid
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Paid Amount (₹) *</Label>
              <Input
                type="number"
                placeholder={`EMI amount: ${INR(markPaidEmi?.amount ?? 0)}`}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label>Collection Note (optional)</Label>
              <Input
                placeholder="e.g. Collected in cash at doorstep"
                value={paidNote}
                onChange={(e) => setPaidNote(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setMarkPaidEmi(null); setPaidAmount(""); setPaidNote(""); }}>Cancel</Button>
            <Button onClick={handleMarkPaid} disabled={markPaidMutation.isPending} className="bg-green-600 hover:bg-green-700">
              {markPaidMutation.isPending ? "Saving…" : "Confirm Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Customer Confirmation Dialog */}
      <Dialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" /> Delete Customer
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="rounded-lg bg-destructive/10 border border-destructive/20 px-4 py-3 flex gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-destructive">This action cannot be undone</p>
                <p className="text-sm text-muted-foreground">
                  All data for <span className="font-semibold text-foreground">{customer.name}</span> — including loan details, all {emis?.length ?? 0} EMI records, and collection history — will be permanently deleted.
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Loan ID: <span className="font-mono font-semibold text-foreground">{customer.loanId}</span>
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={handleDeleteCustomer}
              disabled={deleteCustomerMutation.isPending}
            >
              {deleteCustomerMutation.isPending ? "Deleting…" : "Yes, Delete Permanently"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
