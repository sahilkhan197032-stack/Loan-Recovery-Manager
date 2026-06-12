import { useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { useForm, useController } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateCustomer, useListAgents } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { ArrowLeft, Upload, X, ImageIcon, FileText, Check, Download, Eye } from "lucide-react";
import { queryClient } from "@/lib/queryClient";
import { downloadCustomerPDF } from "@/lib/generate-pdf";

const customerSchema = z.object({
  name: z.string().min(2, "Name is required"),
  fileNumber: z.string().optional(),
  fatherName: z.string().optional(),
  mobile: z.string().min(10, "Valid mobile number required"),
  address: z.string().optional(),
  dob: z.string().optional(),
  fileNumber: z.string().optional(),
  photoUrl: z.string().optional(),
  aadhaarUrl: z.string().optional(),
  panUrl: z.string().optional(),
  signatureUrl: z.string().optional(),
  deviceName: z.string().optional(),
  deviceMobile: z.string().optional(),
  imeiNumber: z.string().optional(),
  cashMemoUrl: z.string().optional(),
  loanAmount: z.coerce.number().min(1000, "Minimum loan amount is ₹1,000"),
  emiAmount: z.coerce.number().min(100, "Minimum EMI is ₹100"),
  fullAmount: z.coerce.number().optional().nullable(),
  downPayment: z.coerce.number().optional().nullable(),
  loanStartDate: z.string().min(1, "Start date required"),
  loanEndDate: z.string().min(1, "End date required"),
  emiDueDate: z.coerce.number().min(1).max(31),
  agentId: z.coerce.number().optional().nullable(),
});

type FormValues = z.infer<typeof customerSchema>;

function FileUploadField({
  label, value, onChange, accept = "image/*", icon: Icon = ImageIcon, hint,
}: {
  label: string; value?: string; onChange: (val: string) => void;
  accept?: string; icon?: React.ElementType; hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
  };
  const isImage = value?.startsWith("data:image") || (value && !value.startsWith("data:"));
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium leading-none">{label}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <div
        className="border-2 border-dashed rounded-lg overflow-hidden cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors"
        onClick={() => !value && inputRef.current?.click()}
      >
        {value ? (
          <div className="relative group">
            {isImage ? (
              <img src={value} alt={label} className="w-full max-h-40 object-contain bg-muted/20 p-2" />
            ) : (
              <div className="flex items-center gap-3 p-4">
                <FileText className="h-8 w-8 text-primary" />
                <span className="text-sm font-medium">{label} uploaded</span>
              </div>
            )}
            <button type="button" onClick={(e) => { e.stopPropagation(); onChange(""); if (inputRef.current) inputRef.current.value = ""; }}
              className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <X className="h-3 w-3" />
            </button>
            <button type="button" onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
              className="absolute bottom-2 right-2 bg-background border rounded px-2 py-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
              Change
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-6 px-4 gap-2">
            <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
              <Icon className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Click to upload <span className="font-medium text-foreground">{label}</span>
            </p>
            <p className="text-xs text-muted-foreground">PNG, JPG, PDF up to 5MB</p>
          </div>
        )}
      </div>
      <input ref={inputRef} type="file" accept={accept} onChange={handleFile} className="hidden" />
    </div>
  );
}

export default function CustomerNew() {
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const createCustomer = useCreateCustomer();
  const { data: agents } = useListAgents();

  const [createdCustomer, setCreatedCustomer] = useState<Record<string, any> | null>(null);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);

  const isAdminOrHr = user?.role === "admin" || (user?.role as string) === "hr";

  const form = useForm<FormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: "", fileNumber: "", fatherName: "", mobile: "", address: "", dob: "",
      photoUrl: "", aadhaarUrl: "", panUrl: "", signatureUrl: "",
      deviceName: "", deviceMobile: "", imeiNumber: "", cashMemoUrl: "",
      loanAmount: 0, emiAmount: 0, fullAmount: null, downPayment: null,
      loanStartDate: new Date().toISOString().split("T")[0],
      loanEndDate: "", emiDueDate: 1, agentId: null,
    },
  });

  const photoCtrl = useController({ control: form.control, name: "photoUrl" });
  const aadhaarCtrl = useController({ control: form.control, name: "aadhaarUrl" });
  const panCtrl = useController({ control: form.control, name: "panUrl" });
  const signCtrl = useController({ control: form.control, name: "signatureUrl" });
  const cashMemoCtrl = useController({ control: form.control, name: "cashMemoUrl" });

  function onSubmit(values: FormValues) {
    createCustomer.mutate(
      { data: values as any },
      {
        onSuccess: (data) => {
          queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
          setCreatedCustomer(data as Record<string, any>);
          setShowSuccessDialog(true);
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to create customer." });
        },
      }
    );
  }

  const handleSuccessClose = () => {
    setShowSuccessDialog(false);
    setCreatedCustomer(null);
    setLocation("/customers");
  };

  const handleAddAnother = () => {
    setShowSuccessDialog(false);
    setCreatedCustomer(null);
    form.reset();
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href="/customers"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Add New Customer</h1>
          <p className="text-sm text-muted-foreground">Fill in the details to register a new loan customer.</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Personal Information */}
          <Card>
            <CardHeader><CardTitle>Personal Information</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem><FormLabel>Full Name *</FormLabel><FormControl><Input placeholder="e.g. Ramesh Kumar Verma" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="fileNumber" render={({ field }) => (
                <FormItem><FormLabel>File Number</FormLabel><FormControl><Input placeholder="e.g. FILE-2026-001" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="fatherName" render={({ field }) => (
                <FormItem><FormLabel>Father's Name</FormLabel><FormControl><Input placeholder="e.g. Suresh Kumar Verma" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="mobile" render={({ field }) => (
                <FormItem><FormLabel>Mobile Number *</FormLabel><FormControl><Input type="tel" placeholder="10-digit mobile number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="dob" render={({ field }) => (
                <FormItem><FormLabel>Date of Birth</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="address" render={({ field }) => (
                <FormItem className="md:col-span-2"><FormLabel>Full Address</FormLabel><FormControl><Input placeholder="House No., Street, City, State, PIN" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </CardContent>
          </Card>

          {/* Device / Product Information */}
          <Card>
            <CardHeader>
              <CardTitle>Device / Product Information</CardTitle>
              <p className="text-sm text-muted-foreground">For device loans — enter the financed device details</p>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField control={form.control} name="deviceName" render={({ field }) => (
                <FormItem><FormLabel>Device / Product Name</FormLabel><FormControl><Input placeholder="e.g. Samsung Galaxy A54" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="deviceMobile" render={({ field }) => (
                <FormItem><FormLabel>Device Mobile Number</FormLabel><FormControl><Input placeholder="SIM number of the device" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="imeiNumber" render={({ field }) => (
                <FormItem><FormLabel>IMEI Number</FormLabel><FormControl><Input placeholder="15-digit IMEI number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <div>
                <FileUploadField
                  label="Cash Memo / Invoice"
                  value={cashMemoCtrl.field.value || ""}
                  onChange={cashMemoCtrl.field.onChange}
                  accept="image/*,application/pdf"
                  icon={FileText}
                  hint="Upload device purchase invoice"
                />
              </div>
            </CardContent>
          </Card>

          {/* Documents */}
          <Card>
            <CardHeader><CardTitle>Customer Photo & Documents</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <FileUploadField label="Customer Photo" value={photoCtrl.field.value || ""} onChange={photoCtrl.field.onChange} accept="image/*" icon={ImageIcon} hint="Passport-size photo" />
              <FileUploadField label="Aadhaar Card" value={aadhaarCtrl.field.value || ""} onChange={aadhaarCtrl.field.onChange} accept="image/*,application/pdf" icon={FileText} hint="Front & back scan" />
              <FileUploadField label="PAN Card" value={panCtrl.field.value || ""} onChange={panCtrl.field.onChange} accept="image/*,application/pdf" icon={FileText} hint="PAN card copy" />
              <FileUploadField label="Signature" value={signCtrl.field.value || ""} onChange={signCtrl.field.onChange} accept="image/*" icon={ImageIcon} hint="Clear signature scan" />
            </CardContent>
          </Card>

          {/* Loan Details */}
          <Card>
            <CardHeader><CardTitle>Loan Details</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 p-3 bg-muted/40 rounded-lg border text-sm text-muted-foreground flex items-center gap-2">
                <span className="text-xs font-mono bg-background border rounded px-2 py-1">AYIJ-XXXXXX</span>
                Loan ID will be auto-generated on save.
              </div>
              <FormField control={form.control} name="loanAmount" render={({ field }) => (
                <FormItem><FormLabel>Loan Amount (₹) *</FormLabel><FormControl><Input type="number" placeholder="50000" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="emiAmount" render={({ field }) => (
                <FormItem><FormLabel>EMI Amount (₹) *</FormLabel><FormControl><Input type="number" placeholder="5000" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="fullAmount" render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Amount (₹)</FormLabel>
                  <FormControl><Input type="number" placeholder="Total repayable incl. interest" {...field} value={field.value ?? ""} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="downPayment" render={({ field }) => (
                <FormItem>
                  <FormLabel>Down Payment (₹)</FormLabel>
                  <FormControl><Input type="number" placeholder="Initial payment at disbursement" {...field} value={field.value ?? ""} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="loanStartDate" render={({ field }) => (
                <FormItem><FormLabel>Loan Start Date *</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="loanEndDate" render={({ field }) => (
                <FormItem><FormLabel>Loan End Date *</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="emiDueDate" render={({ field }) => (
                <FormItem><FormLabel>EMI Due Day (1–31)</FormLabel><FormControl><Input type="number" min={1} max={31} placeholder="5" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="agentId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Assign Recovery Agent</FormLabel>
                  <Select onValueChange={(v) => field.onChange(v === "none" ? null : Number(v))} defaultValue={field.value?.toString() || "none"}>
                    <FormControl>
                      <SelectTrigger><SelectValue placeholder="Select agent" /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">— Unassigned —</SelectItem>
                      {agents?.map((agent) => (
                        <SelectItem key={agent.id} value={agent.id.toString()}>{agent.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4 pb-8">
            <Button variant="outline" asChild><Link href="/customers">Cancel</Link></Button>
            <Button type="submit" disabled={createCustomer.isPending}>
              {createCustomer.isPending ? "Saving…" : "Save Customer"}
            </Button>
          </div>
        </form>
      </Form>

      {/* Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={(open) => { if (!open) handleSuccessClose(); }}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-700">
              <Check className="h-5 w-5" /> Customer Added Successfully
            </DialogTitle>
          </DialogHeader>
          <div className="py-3 space-y-4">
            <div className="rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 p-4">
              <p className="text-sm font-semibold text-green-800 dark:text-green-300">{createdCustomer?.name}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Loan ID: <span className="font-mono font-bold">{createdCustomer?.loanId}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                {createdCustomer?.totalEmis} EMIs created · ₹{createdCustomer?.emiAmount?.toLocaleString("en-IN")}/month
              </p>
            </div>

            {isAdminOrHr && (
              <Button
                variant="outline"
                className="w-full gap-2 border-primary text-primary hover:bg-primary/5"
                onClick={() => createdCustomer && downloadCustomerPDF(createdCustomer)}
              >
                <Download className="h-4 w-4" />
                Download Customer PDF
              </Button>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={handleAddAnother}>Add Another</Button>
            <Button onClick={handleSuccessClose}>
              <Eye className="mr-2 h-4 w-4" /> View Customer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
