import { useState, useEffect, useRef } from "react";
import { useListHrUsers, useCreateHrUser, useUpdateHrUser, useDeleteHrUser } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Search, Plus, Copy, Check, RefreshCw, UserX, UserCheck, Camera, Trash2, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function generateUsername(name: string): string {
  const parts = name.toLowerCase().trim().replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
  const base = parts.slice(0, 2).join(".");
  const suffix = Math.floor(100 + Math.random() * 900);
  return `hr.${base || "user"}${suffix}`;
}

function generatePassword(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `Ayij@${digits}`;
}

export default function HrUsers() {
  const [search, setSearch] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [genUsername, setGenUsername] = useState("");
  const [genPassword, setGenPassword] = useState("");
  const [createdCreds, setCreatedCreds] = useState<{ username: string; password: string; name: string } | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const { data: hrUsers, isLoading, refetch } = useListHrUsers();
  const createMutation = useCreateHrUser();
  const updateMutation = useUpdateHrUser();
  const deleteMutation = useDeleteHrUser();
  const { toast } = useToast();

  useEffect(() => {
    if (name.trim().length >= 2) setGenUsername(generateUsername(name));
  }, [name]);

  const openDialog = () => {
    const pwd = generatePassword();
    setName(""); setMobile(""); setEmail(""); setAddress(""); setPhotoUrl("");
    setGenUsername(""); setGenPassword(pwd);
    setShowDialog(true);
  };

  const regenerateCreds = () => {
    if (name.trim().length >= 2) setGenUsername(generateUsername(name));
    setGenPassword(generatePassword());
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    });
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = () => {
    if (!name.trim() || !genUsername || !genPassword) {
      toast({ variant: "destructive", title: "Missing fields", description: "Name, username, and password are required." });
      return;
    }
    createMutation.mutate(
      {
        data: {
          name: name.trim(),
          username: genUsername,
          password: genPassword,
          mobile: mobile.trim() || undefined,
          email: email.trim() || undefined,
          address: address.trim() || undefined,
          photoUrl: photoUrl || undefined,
        },
      },
      {
        onSuccess: () => {
          setCreatedCreds({ username: genUsername, password: genPassword, name: name.trim() });
          setShowDialog(false);
          setShowSuccess(true);
          refetch();
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to create HR account. Username may already exist." });
        },
      }
    );
  };

  const toggleActive = (userId: number, currentlyActive: boolean) => {
    updateMutation.mutate(
      { id: userId, data: { isActive: !currentlyActive } },
      {
        onSuccess: () => {
          toast({ title: currentlyActive ? "Account deactivated" : "Account activated" });
          refetch();
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to update account status." });
        },
      }
    );
  };

  const handleDelete = (userId: number) => {
    deleteMutation.mutate(
      { id: userId },
      {
        onSuccess: () => {
          toast({ title: "HR account deleted" });
          setDeleteConfirm(null);
          refetch();
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to delete HR account." });
          setDeleteConfirm(null);
        },
      }
    );
  };

  const filteredUsers = hrUsers?.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      (u.mobile ?? "").includes(search)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">HR Users</h1>
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {hrUsers?.length ?? 0} HR accounts total
          </p>
        </div>
        <Button onClick={openDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add HR User
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-lg font-medium">HR Accounts</CardTitle>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search HR users..."
                className="w-full pl-8 sm:w-[300px]"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>HR Manager</TableHead>
                <TableHead>Login ID</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center h-24 text-muted-foreground">Loading HR users…</TableCell>
                </TableRow>
              ) : filteredUsers?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center h-24 text-muted-foreground">
                    No HR accounts yet. Add one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                filteredUsers?.map((user) => (
                  <TableRow key={user.id} className={!user.isActive ? "opacity-60" : ""}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {user.photoUrl ? (
                          <img src={user.photoUrl} alt={user.name} className="h-9 w-9 rounded-full object-cover border" />
                        ) : (
                          <div className="h-9 w-9 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-sm font-bold text-blue-700 dark:text-blue-300">
                            {user.name.charAt(0)}
                          </div>
                        )}
                        <p className="font-medium">{user.name}</p>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">{user.username}</TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm">{user.mobile || "—"}</p>
                        {user.email && <p className="text-xs text-muted-foreground">{user.email}</p>}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[140px] truncate">
                      {user.address || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.isActive ? "default" : "secondary"} className={user.isActive ? "bg-blue-600 hover:bg-blue-700" : ""}>
                        {user.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleActive(user.id, user.isActive)}
                          title={user.isActive ? "Deactivate" : "Activate"}
                          className={user.isActive ? "text-orange-600 hover:text-orange-700" : "text-green-600 hover:text-green-700"}
                        >
                          {user.isActive ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteConfirm(user.id)}
                          className="text-destructive hover:text-destructive"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add HR Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add HR Account</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex flex-col items-center gap-2">
              <div
                className="relative h-24 w-24 rounded-full border-4 border-dashed border-muted-foreground/30 overflow-hidden cursor-pointer hover:border-primary/50 transition-colors bg-muted/20 flex items-center justify-center"
                onClick={() => photoInputRef.current?.click()}
              >
                {photoUrl ? (
                  <img src={photoUrl} alt="HR photo" className="h-full w-full object-cover" />
                ) : (
                  <Camera className="h-8 w-8 text-muted-foreground/50" />
                )}
                <div className="absolute inset-0 bg-black/20 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity rounded-full">
                  <Camera className="h-6 w-6 text-white" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">Click to upload photo</p>
              <input ref={photoInputRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Full Name *</Label>
                <Input placeholder="e.g. Meena Sharma" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Mobile Number</Label>
                <Input placeholder="10-digit mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} maxLength={10} />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" placeholder="hr@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Address</Label>
                <Input placeholder="Full residential address" value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
            </div>

            <div className="rounded-lg border bg-muted/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Auto-generated Credentials</p>
                <Button variant="ghost" size="sm" onClick={regenerateCreds} className="h-7 gap-1 text-xs">
                  <RefreshCw className="h-3 w-3" /> Regenerate
                </Button>
              </div>
              <div className="space-y-2">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Login ID (Username)</Label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded bg-background border px-3 py-1.5 text-sm font-mono">{genUsername || "—"}</code>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => copyToClipboard(genUsername, "username")} disabled={!genUsername}>
                      {copiedField === "username" ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Password</Label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded bg-background border px-3 py-1.5 text-sm font-mono">{genPassword}</code>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => copyToClipboard(genPassword, "password")}>
                      {copiedField === "password" ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">HR users can log in to the admin panel to view data.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating…" : "Create HR Account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Success Dialog */}
      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="text-green-700 flex items-center gap-2">
              <Check className="h-5 w-5" /> HR Account Created
            </DialogTitle>
          </DialogHeader>
          {createdCreds && (
            <div className="space-y-4 py-2">
              <p className="text-sm text-muted-foreground">
                <strong>{createdCreds.name}</strong> can now log in to the admin panel:
              </p>
              <div className="rounded-lg border bg-green-50 dark:bg-green-950/20 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Login ID</p>
                    <p className="font-mono font-semibold text-sm">{createdCreds.username}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => copyToClipboard(createdCreds.username, "su")}>
                    {copiedField === "su" ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
                <div className="border-t border-green-200 dark:border-green-800" />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Password</p>
                    <p className="font-mono font-semibold text-sm">{createdCreds.password}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => copyToClipboard(createdCreds.password, "sp")}>
                    {copiedField === "sp" ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>
              <p className="text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 rounded px-3 py-2 border border-amber-200 dark:border-amber-800">
                Save these credentials — password cannot be retrieved later.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setShowSuccess(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle className="text-destructive">Delete HR Account?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            This will permanently delete the HR account. This action cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
