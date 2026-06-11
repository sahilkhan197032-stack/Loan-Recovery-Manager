import { useState, useRef } from "react";
import {
  useListAllPaymentMethods,
  useCreatePaymentMethod,
  useUpdatePaymentMethod,
  useDeletePaymentMethod,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Layout } from "@/components/layout";
import {
  Plus,
  Pencil,
  Trash2,
  QrCode,
  Upload,
  Smartphone,
  Banknote,
  CreditCard,
  Wallet,
} from "lucide-react";
import { queryClient } from "@/lib/queryClient";

const TYPE_OPTIONS = [
  { value: "phonePe", label: "PhonePe" },
  { value: "googlePay", label: "Google Pay" },
  { value: "bhimUpi", label: "BHIM UPI" },
  { value: "upi", label: "Other UPI" },
  { value: "mobileBanking", label: "Mobile Banking" },
  { value: "cash", label: "Cash" },
  { value: "other", label: "Other" },
];

function typeIcon(type: string) {
  if (type === "cash") return <Banknote className="h-5 w-5" />;
  if (type === "mobileBanking") return <Smartphone className="h-5 w-5" />;
  if (type === "phonePe" || type === "googlePay") return <Wallet className="h-5 w-5" />;
  if (type.toLowerCase().includes("upi") || type === "bhimUpi") return <QrCode className="h-5 w-5" />;
  return <CreditCard className="h-5 w-5" />;
}

function hasQr(type: string) {
  return !["cash", "mobileBanking"].includes(type);
}

interface FormState {
  name: string;
  type: string;
  qrCode: string | null;
  isActive: boolean;
  sortOrder: number;
}

const BLANK: FormState = { name: "", type: "upi", qrCode: null, isActive: true, sortOrder: 0 };

export default function PaymentGateways() {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: methods = [], isLoading } = useListAllPaymentMethods();
  const createMutation = useCreatePaymentMethod();
  const updateMutation = useUpdatePaymentMethod();
  const deleteMutation = useDeletePaymentMethod();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(BLANK);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [previewQr, setPreviewQr] = useState<string | null>(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
    queryClient.invalidateQueries({ queryKey: ["/api/payment-methods/all"] });
  };

  function openCreate() {
    setEditingId(null);
    setForm(BLANK);
    setDialogOpen(true);
  }

  function openEdit(m: any) {
    setEditingId(m.id);
    setForm({
      name: m.name,
      type: m.type,
      qrCode: m.qrCode ?? null,
      isActive: m.isActive,
      sortOrder: m.sortOrder,
    });
    setDialogOpen(true);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((f) => ({ ...f, qrCode: reader.result as string }));
    };
    reader.readAsDataURL(file);
  }

  async function handleSave() {
    if (!form.name.trim()) { toast({ title: "Name required", variant: "destructive" }); return; }

    const body: any = {
      name: form.name.trim(),
      type: form.type,
      isActive: form.isActive,
      sortOrder: form.sortOrder,
      qrCode: form.qrCode ?? undefined,
    };

    try {
      if (editingId !== null) {
        await updateMutation.mutateAsync({ id: editingId, data: body });
        toast({ title: "Payment method updated" });
      } else {
        await createMutation.mutateAsync({ data: body });
        toast({ title: "Payment method created" });
      }
      invalidate();
      setDialogOpen(false);
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    }
  }

  async function handleDelete() {
    if (deleteId === null) return;
    try {
      await deleteMutation.mutateAsync({ id: deleteId });
      toast({ title: "Deleted" });
      invalidate();
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    }
    setDeleteId(null);
  }

  async function toggleActive(m: any) {
    try {
      await updateMutation.mutateAsync({ id: m.id, data: { name: m.name, type: m.type, isActive: !m.isActive } });
      invalidate();
    } catch {
      toast({ title: "Failed to update", variant: "destructive" });
    }
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Payment Gateways</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Manage payment methods shown to agents during collection. Upload QR codes for digital payments.
            </p>
          </div>
          <Button onClick={openCreate} className="gap-2">
            <Plus className="h-4 w-4" /> Add Method
          </Button>
        </div>

        {isLoading ? (
          <div className="text-muted-foreground text-sm">Loading…</div>
        ) : methods.length === 0 ? (
          <div className="rounded-xl border border-dashed p-12 text-center">
            <QrCode className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium">No payment methods yet</p>
            <p className="text-sm text-muted-foreground mt-1">Add Cash, PhonePe, UPI or other methods for agents to use.</p>
            <Button className="mt-4 gap-2" onClick={openCreate}><Plus className="h-4 w-4" /> Add First Method</Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(methods as any[]).map((m) => (
              <div
                key={m.id}
                className={`rounded-xl border bg-card p-5 flex flex-col gap-3 transition-opacity ${m.isActive ? "" : "opacity-60"}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      {typeIcon(m.type)}
                    </div>
                    <div>
                      <p className="font-semibold text-sm leading-tight">{m.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{TYPE_OPTIONS.find(t => t.value === m.type)?.label ?? m.type}</p>
                    </div>
                  </div>
                  <Switch checked={m.isActive} onCheckedChange={() => toggleActive(m)} />
                </div>

                {m.qrCode && (
                  <button
                    onClick={() => setPreviewQr(m.qrCode)}
                    className="w-full rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3 flex items-center justify-center gap-2 hover:bg-primary/10 transition-colors text-primary text-sm font-medium"
                  >
                    <QrCode className="h-4 w-4" /> View QR Code
                  </button>
                )}

                {!m.qrCode && hasQr(m.type) && (
                  <p className="text-xs text-muted-foreground text-center border border-dashed rounded-lg py-2">No QR uploaded yet</p>
                )}

                <div className="flex gap-2 pt-1 border-t">
                  <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => openEdit(m)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button size="sm" variant="outline" className="text-destructive hover:text-destructive gap-1" onClick={() => setDeleteId(m.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? "Edit Payment Method" : "Add Payment Method"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Name <span className="text-destructive">*</span></Label>
              <Input
                placeholder="e.g. PhonePe, Cash, HDFC UPI"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label>Type</Label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              >
                {TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label>Sort Order</Label>
              <Input
                type="number"
                placeholder="0"
                value={form.sortOrder}
                onChange={(e) => setForm((f) => ({ ...f, sortOrder: parseInt(e.target.value) || 0 }))}
              />
              <p className="text-xs text-muted-foreground">Lower numbers appear first</p>
            </div>

            {hasQr(form.type) && (
              <div className="space-y-2">
                <Label>QR Code Image</Label>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                <Button
                  type="button"
                  variant="outline"
                  className="w-full gap-2"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="h-4 w-4" />
                  {form.qrCode ? "Change QR Image" : "Upload QR Image"}
                </Button>
                {form.qrCode && (
                  <div className="flex flex-col items-center gap-2">
                    <img src={form.qrCode} alt="QR preview" className="h-40 w-40 object-contain rounded-lg border" />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive text-xs"
                      onClick={() => setForm((f) => ({ ...f, qrCode: null }))}
                    >
                      Remove QR
                    </Button>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground">Show this method to agents</p>
              </div>
              <Switch checked={form.isActive} onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {editingId ? "Save Changes" : "Add Method"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* QR Preview Dialog */}
      <Dialog open={!!previewQr} onOpenChange={() => setPreviewQr(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>QR Code</DialogTitle></DialogHeader>
          {previewQr && <img src={previewQr} alt="QR Code" className="w-full object-contain rounded-lg" />}
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete payment method?</AlertDialogTitle>
            <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
