import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useListAgents, useCreateAgent, useUpdateAgent, useDeleteAgent } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Search, Plus, Copy, Check, RefreshCw, UserX, UserCheck, Camera, Trash2, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function generateUsername(name: string): string {
  const parts = name.toLowerCase().trim().replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
  const base = parts.slice(0, 2).join(".");
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${base || "agent"}${suffix}`;
}

function generatePassword(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `Agent@${digits}`;
}

export default function Agents() {
  const [search, setSearch] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: number; name: string } | null>(null);

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [genUsername, setGenUsername] = useState("");
  const [genPassword, setGenPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [createdCreds, setCreatedCreds] = useState<{ username: string; password: string; name: string } | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const { data: agents, isLoading, refetch } = useListAgents();
  const createMutation = useCreateAgent();
  const updateMutation = useUpdateAgent();
  const deleteMutation = useDeleteAgent();
  const { toast } = useToast();

  useEffect(() => {
    if (name.trim().length >= 2) {
      setGenUsername(generateUsername(name));
    }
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
    if (!name.trim() || !mobile.trim() || !genUsername || !genPassword) {
      toast({ variant: "destructive", title: "Missing fields", description: "Name, mobile, username, and password are required." });
      return;
    }
    if (genPassword.length < 6) {
      toast({ variant: "destructive", title: "Password too short", description: "Password must be at least 6 characters." });
      return;
    }
    createMutation.mutate(
      { data: { name: name.trim(), mobile: mobile.trim(), email: email.trim() || undefined, address: address.trim() || undefined, photoUrl: photoUrl || undefined, username: genUsername, password: genPassword } },
      {
        onSuccess: () => {
          setCreatedCreds({ username: genUsername, password: genPassword, name: name.trim() });
          setShowDialog(false);
          setShowSuccess(true);
          refetch();
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to create agent. Username may already exist." });
        },
      }
    );
  };

  const handleDelete = (agentId: number) => {
    deleteMutation.mutate(
      { id: agentId },
      {
        onSuccess: () => {
          toast({ title: "Agent deleted" });
          setDeleteConfirm(null);
          refetch();
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to delete agent." });
          setDeleteConfirm(null);
        },
      }
    );
  };

  const toggleActive = (agentId: number, currentlyActive: boolean) => {
    updateMutation.mutate(
      { id: agentId, data: { isActive: !currentlyActive } },
      {
        onSuccess: () => {
          toast({ title: currentlyActive ? "Agent deactivated" : "Agent activated" });
          refetch();
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to update agent status." });
        },
      }
    );
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);

  const filteredAgents = agents?.filter(
    (a) =>
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.mobile.includes(search) ||
      a.username.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Recovery Agents</h1>
          <p className="text-sm text-muted-foreground">{agents?.length ?? 0} agents total</p>
        </div>
        {isAdmin && (
          <Button onClick={openDialog}>
            <Plus className="mr-2 h-4 w-4" />
            Add Agent
          </Button>
        )}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="text-lg font-medium">All Agents</CardTitle>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search agents..."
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
                <TableHead>Agent</TableHead>
                <TableHead>Login ID</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Customers</TableHead>
                <TableHead className="text-right">Collected</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">Loading agents…</TableCell>
                </TableRow>
              ) : filteredAgents?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">No agents found</TableCell>
                </TableRow>
              ) : (
                filteredAgents?.map((agent) => (
                  <TableRow key={agent.id} className={!agent.isActive ? "opacity-60" : ""}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        {agent.photoUrl ? (
                          <img src={agent.photoUrl} alt={agent.name} className="h-8 w-8 rounded-full object-cover border" />
                        ) : (
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                            {agent.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <p className="font-medium">{agent.name}</p>
                          {agent.address && <p className="text-xs text-muted-foreground truncate max-w-[120px]">{agent.address}</p>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground font-mono text-sm">{agent.username}</TableCell>
                    <TableCell>
                      <div>
                        <p className="text-sm">{agent.mobile}</p>
                        {agent.email && <p className="text-xs text-muted-foreground">{agent.email}</p>}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={agent.isActive ? "default" : "secondary"}
                        className={agent.isActive ? "bg-primary hover:bg-primary/90" : ""}
                      >
                        {agent.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">{agent.assignedCustomers || 0}</TableCell>
                    <TableCell className="text-right font-medium text-primary">
                      {formatCurrency(agent.totalCollected || 0)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleActive(agent.id, agent.isActive)}
                            title={agent.isActive ? "Deactivate" : "Activate"}
                            className={agent.isActive ? "text-orange-600 hover:text-orange-700" : "text-green-600 hover:text-green-700"}
                          >
                            {agent.isActive ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/agents/${agent.id}`}>View</Link>
                        </Button>
                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteConfirm({ id: agent.id, name: agent.name })}
                            className="text-destructive hover:text-destructive"
                            title="Delete agent"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add Agent Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Agent</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* Photo Upload */}
            <div className="flex flex-col items-center gap-2">
              <div
                className="relative h-24 w-24 rounded-full border-4 border-dashed border-muted-foreground/30 overflow-hidden cursor-pointer hover:border-primary/50 transition-colors bg-muted/20 flex items-center justify-center"
                onClick={() => photoInputRef.current?.click()}
              >
                {photoUrl ? (
                  <img src={photoUrl} alt="Agent photo" className="h-full w-full object-cover" />
                ) : (
                  <Camera className="h-8 w-8 text-muted-foreground/50" />
                )}
                <div className="absolute inset-0 bg-black/20 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity rounded-full">
                  <Camera className="h-6 w-6 text-white" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">Click to upload agent photo</p>
              <input ref={photoInputRef} type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="ag-name">Full Name *</Label>
                <Input id="ag-name" placeholder="e.g. Rajan Kumar" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ag-mobile">Mobile Number *</Label>
                <Input id="ag-mobile" placeholder="10-digit mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} maxLength={10} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ag-email">Email (optional)</Label>
                <Input id="ag-email" type="email" placeholder="agent@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="ag-address">Address</Label>
                <Input id="ag-address" placeholder="Full residential address" value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
            </div>

            <div className="rounded-lg border bg-muted/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Login Credentials</p>
                <Button variant="ghost" size="sm" onClick={regenerateCreds} className="h-7 gap-1 text-xs">
                  <RefreshCw className="h-3 w-3" /> Auto-generate
                </Button>
              </div>
              <div className="space-y-2">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Login ID (Username) *</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      className="flex-1 font-mono text-sm"
                      placeholder="e.g. rajan.kumar456"
                      value={genUsername}
                      onChange={(e) => setGenUsername(e.target.value.toLowerCase().replace(/\s/g, ""))}
                    />
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => copyToClipboard(genUsername, "username")} disabled={!genUsername}>
                      {copiedField === "username" ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Password * (min. 6 characters)</Label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Input
                        type={showPwd ? "text" : "password"}
                        className="font-mono text-sm pr-9"
                        placeholder="Set a password"
                        value={genPassword}
                        onChange={(e) => setGenPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        onClick={() => setShowPwd((v) => !v)}
                      >
                        {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => copyToClipboard(genPassword, "password")} disabled={!genPassword}>
                      {copiedField === "password" ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">You can edit these or click "Auto-generate" to create random credentials. Share with the agent for login.</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating…" : "Create Agent"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle className="text-destructive">Delete Agent?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            This will permanently delete <strong>{deleteConfirm?.name}</strong> and their login account. This cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => deleteConfirm && handleDelete(deleteConfirm.id)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting…" : "Delete Agent"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Success Dialog */}
      <Dialog open={showSuccess} onOpenChange={setShowSuccess}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="text-green-700 flex items-center gap-2">
              <Check className="h-5 w-5" /> Agent Created Successfully
            </DialogTitle>
          </DialogHeader>
          {createdCreds && (
            <div className="space-y-4 py-2">
              <p className="text-sm text-muted-foreground">
                <strong>{createdCreds.name}</strong> has been added. Share these login credentials:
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
                Save these credentials now — the password cannot be retrieved later.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setShowSuccess(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
