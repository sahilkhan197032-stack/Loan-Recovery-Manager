import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useListAgents, useCreateAgent } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Search, Plus, Copy, Check, RefreshCw } from "lucide-react";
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

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [genUsername, setGenUsername] = useState("");
  const [genPassword, setGenPassword] = useState("");
  const [createdCreds, setCreatedCreds] = useState<{ username: string; password: string; name: string } | null>(null);

  const { data: agents, isLoading, refetch } = useListAgents();
  const createMutation = useCreateAgent();
  const { toast } = useToast();

  useEffect(() => {
    if (name.trim().length >= 2) {
      setGenUsername(generateUsername(name));
    }
  }, [name]);

  const openDialog = () => {
    const pwd = generatePassword();
    setName("");
    setMobile("");
    setEmail("");
    setGenUsername("");
    setGenPassword(pwd);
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

  const handleSubmit = () => {
    if (!name.trim() || !mobile.trim() || !genUsername || !genPassword) {
      toast({ variant: "destructive", title: "Missing fields", description: "Name, mobile, username, and password are required." });
      return;
    }
    createMutation.mutate(
      { data: { name: name.trim(), mobile: mobile.trim(), email: email.trim() || undefined, username: genUsername, password: genPassword } },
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
        <h1 className="text-2xl font-bold tracking-tight">Recovery Agents</h1>
        <Button onClick={openDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add Agent
        </Button>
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
                <TableHead>Name</TableHead>
                <TableHead>Login ID</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Customers</TableHead>
                <TableHead className="text-right">Total Collected</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">
                    Loading agents…
                  </TableCell>
                </TableRow>
              ) : filteredAgents?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24 text-muted-foreground">
                    No agents found
                  </TableCell>
                </TableRow>
              ) : (
                filteredAgents?.map((agent) => (
                  <TableRow key={agent.id}>
                    <TableCell className="font-medium">{agent.name}</TableCell>
                    <TableCell className="text-muted-foreground font-mono text-sm">{agent.username}</TableCell>
                    <TableCell>{agent.mobile}</TableCell>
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
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/agents/${agent.id}`}>View</Link>
                      </Button>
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
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Add New Agent</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="ag-name">Full Name *</Label>
              <Input
                id="ag-name"
                placeholder="e.g. Rajan Kumar"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ag-mobile">Mobile Number *</Label>
              <Input
                id="ag-mobile"
                placeholder="10-digit mobile"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                maxLength={10}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ag-email">Email (optional)</Label>
              <Input
                id="ag-email"
                type="email"
                placeholder="agent@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="rounded-lg border bg-muted/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Auto-generated Credentials</p>
                <Button variant="ghost" size="sm" onClick={regenerateCreds} className="h-7 gap-1 text-xs">
                  <RefreshCw className="h-3 w-3" />
                  Regenerate
                </Button>
              </div>
              <div className="space-y-2">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Login ID (Username)</Label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded bg-background border px-3 py-1.5 text-sm font-mono">
                      {genUsername || "—"}
                    </code>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() => copyToClipboard(genUsername, "username")}
                      disabled={!genUsername}
                    >
                      {copiedField === "username" ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Password</Label>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 rounded bg-background border px-3 py-1.5 text-sm font-mono">
                      {genPassword}
                    </code>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0"
                      onClick={() => copyToClipboard(genPassword, "password")}
                    >
                      {copiedField === "password" ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Share these credentials with the agent. They use them to log into the mobile app.
              </p>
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

      {/* Success Dialog — show credentials */}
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
                <strong>{createdCreds.name}</strong> has been added. Share these login credentials with the agent:
              </p>
              <div className="rounded-lg border bg-green-50 dark:bg-green-950/20 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Login ID (Username)</p>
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
                Save these credentials now — the password cannot be retrieved later. You can reset it from the agent detail page.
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
