import { useRef, useEffect } from "react";
import { Link, useLocation, useRoute } from "wouter";
import { useForm, useController } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useGetCustomer, useUpdateCustomer, useListAgents } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, X, ImageIcon, FileText } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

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
  loanAmount: z.coerce.number().min(1000, "Minimum loan amount is ₹1,000"),
  emiAmount: z.coerce.number().min(100, "Minimum EMI is ₹100"),
  loanStartDate: z.string().min(1, "Start date required"),
  loanEndDate: z.string().min(1, "End date required"),
  emiDueDate: z.coerce.number().min(1).max(31),
  agentId: z.coerce.number().optional().nullable(),
});

type FormValues = z.infer<typeof customerSchema>;

function FileUploadField({
  label,
  value,
  onChange,
  accept = "image/*",
  icon: Icon = ImageIcon,
  hint,
}: {
  label: string;
  value?: string;
  onChange: (val: string) => void;
  accept?: string;
  icon?: React.ElementType;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
  };

  const isImage = value?.startsWith("data:image") || (!!value && !value.startsWith("data:"));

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
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onChange(""); if (inputRef.current) inputRef.current.value = ""; }}
              className="absolute top-2 right-2 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
              className="absolute bottom-2 right-2 bg-background border rounded px-2 py-1 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
            >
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

export default function CustomerEdit() {
  const [, params] = useRoute("/customers/:id/edit");
  const id = Number(params?.id);
  const [_, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: customer, isLoading } = useGetCustomer(id, { query: { enabled: !!id } as any });
  const updateCustomer = useUpdateCustomer();
  const { data: agents } = useListAgents();

  const form = useForm<FormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: "",
      fileNumber: "",
      fatherName: "",
      mobile: "",
      address: "",
      dob: "",
      fileNumber: "",
      photoUrl: "",
      aadhaarUrl: "",
      panUrl: "",
      signatureUrl: "",
      loanAmount: 0,
      emiAmount: 0,
      loanStartDate: "",
      loanEndDate: "",
      emiDueDate: 1,
      agentId: null,
    },
  });

  useEffect(() => {
    if (customer) {
      form.reset({
        name: customer.name ?? "",
        fileNumber: (customer as any).fileNumber ?? "",
        fatherName: customer.fatherName ?? "",
        mobile: customer.mobile ?? "",
        address: customer.address ?? "",
        dob: customer.dob ?? "",
        fileNumber: (customer as any).fileNumber ?? "",
        photoUrl: customer.photoUrl ?? "",
        aadhaarUrl: customer.aadhaarUrl ?? "",
        panUrl: customer.panUrl ?? "",
        signatureUrl: customer.signatureUrl ?? "",
        loanAmount: customer.loanAmount ?? 0,
        emiAmount: customer.emiAmount ?? 0,
        loanStartDate: customer.loanStartDate ?? "",
        loanEndDate: customer.loanEndDate ?? "",
        emiDueDate: customer.emiDueDate ?? 1,
        agentId: customer.agentId ?? null,
      });
    }
  }, [customer, form]);

  const photoCtrl = useController({ control: form.control, name: "photoUrl" });
  const aadhaarCtrl = useController({ control: form.control, name: "aadhaarUrl" });
  const panCtrl = useController({ control: form.control, name: "panUrl" });
  const signCtrl = useController({ control: form.control, name: "signatureUrl" });

  function onSubmit(values: FormValues) {
    updateCustomer.mutate(
      { id, data: values },
      {
        onSuccess: () => {
          toast({ title: "Customer updated", description: "Changes saved successfully." });
          queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
          queryClient.invalidateQueries({ queryKey: [`/api/customers/${id}`] });
          setLocation(`/customers/${id}`);
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to update customer." });
        },
      }
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        Loading customer data…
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

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href={`/customers/${id}`}><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Edit Customer</h1>
          <p className="text-sm text-muted-foreground font-mono">{customer.loanId} · {customer.name}</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name *</FormLabel>
                  <FormControl><Input placeholder="e.g. Ramesh Kumar Verma" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="fileNumber" render={({ field }) => (
                <FormItem>
                  <FormLabel>File Number</FormLabel>
                  <FormControl><Input placeholder="e.g. FILE-2026-001" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="fatherName" render={({ field }) => (
                <FormItem>
                  <FormLabel>Father's Name</FormLabel>
                  <FormControl><Input placeholder="e.g. Suresh Kumar Verma" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="mobile" render={({ field }) => (
                <FormItem>
                  <FormLabel>Mobile Number *</FormLabel>
                  <FormControl><Input type="tel" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="dob" render={({ field }) => (
                <FormItem>
                  <FormLabel>Date of Birth</FormLabel>
                  <FormControl><Input type="date" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="address" render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Full Address</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="fileNumber" render={({ field }) => (
                <FormItem>
                  <FormLabel>File Number</FormLabel>
                  <FormControl><Input placeholder="e.g. FILE-2024-001" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Customer Photo & Documents</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <FileUploadField
                label="Customer Photo"
                value={photoCtrl.field.value || ""}
                onChange={photoCtrl.field.onChange}
                accept="image/*"
                icon={ImageIcon}
                hint="Passport-size photo"
              />
              <FileUploadField
                label="Aadhaar Card"
                value={aadhaarCtrl.field.value || ""}
                onChange={aadhaarCtrl.field.onChange}
                accept="image/*,application/pdf"
                icon={FileText}
                hint="Front & back scan"
              />
              <FileUploadField
                label="PAN Card"
                value={panCtrl.field.value || ""}
                onChange={panCtrl.field.onChange}
                accept="image/*,application/pdf"
                icon={FileText}
                hint="PAN card copy"
              />
              <FileUploadField
                label="Signature"
                value={signCtrl.field.value || ""}
                onChange={signCtrl.field.onChange}
                accept="image/*"
                icon={ImageIcon}
                hint="Clear signature scan"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Loan Details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 p-3 bg-muted/40 rounded-lg border text-sm text-muted-foreground flex items-center gap-2">
                <span className="text-xs font-mono bg-background border rounded px-2 py-1 font-semibold text-primary">
                  {customer.loanId}
                </span>
                Loan ID is auto-generated and cannot be changed.
              </div>
              <FormField control={form.control} name="loanAmount" render={({ field }) => (
                <FormItem>
                  <FormLabel>Loan Amount (₹) *</FormLabel>
                  <FormControl><Input type="number" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="emiAmount" render={({ field }) => (
                <FormItem>
                  <FormLabel>EMI Amount (₹) *</FormLabel>
                  <FormControl><Input type="number" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="loanStartDate" render={({ field }) => (
                <FormItem>
                  <FormLabel>Loan Start Date *</FormLabel>
                  <FormControl><Input type="date" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="loanEndDate" render={({ field }) => (
                <FormItem>
                  <FormLabel>Loan End Date *</FormLabel>
                  <FormControl><Input type="date" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="emiDueDate" render={({ field }) => (
                <FormItem>
                  <FormLabel>EMI Due Day (1–31)</FormLabel>
                  <FormControl><Input type="number" min={1} max={31} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="agentId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Assign Recovery Agent</FormLabel>
                  <Select
                    onValueChange={(v) => field.onChange(v === "none" ? null : Number(v))}
                    value={field.value?.toString() || "none"}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select agent" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">— Unassigned —</SelectItem>
                      {agents?.map((agent) => (
                        <SelectItem key={agent.id} value={agent.id.toString()}>
                          {agent.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4 pb-8">
            <Button variant="outline" asChild>
              <Link href={`/customers/${id}`}>Cancel</Link>
            </Button>
            <Button type="submit" disabled={updateCustomer.isPending}>
              {updateCustomer.isPending ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
