import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useGetAgent, useGetAgentPerformance, useUpdateAgent, useListAgents, useGetAgentCustomers,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { ArrowLeft, Phone, Mail, Users, IndianRupee, KeyRound, Eye, EyeOff, Copy, Check, ArrowRightLeft } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useToast } from "@/hooks/use-toast";

export default function AgentDetail() {
  const [, params] = useRoute("/agents/:id");
  const id = Number(params?.id);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: agent, isLoading, refetch } = useGetAgent(id, { query: { enabled: !!id } as any });
  const { data: performance } = useGetAgentPerformance(id, { query: { enabled: !!id } as any });
  const { data: agentCustomers } = useGetAgentCustomers(id, { query: { enabled: !!id } as any });
  const { data: allAgents } = useListAgents();
  const updateAgent = useUpdateAgent();

  const [resetOpen, setResetOpen] = useState(false);
  const [newPwd, setNewPwd] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [copied, setCopied] = useState(false);

  const [transferOpen, setTransferOpen] = useState(false);
  const [toAgentId, setToAgentId] = useState<string>("");

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);

  function openReset() {
    setNewPwd("");
    setShowPwd(false);
    setCopied(false);
    setResetOpen(true);
  }

  async function handleReset() {
    if (!newPwd || newPwd.length < 6) {
      toast({ variant: "destructive", title: "Password too short", description: "Minimum 6 characters." });
      return;
    }
    try {
      await updateAgent.mutateAsync({ id, data: { password: newPwd } });
      toast({ title: "Password reset", description: `Password for ${agent?.username} has been updated.` });
      setResetOpen(false);
      refetch();
    } catch {
      toast({ variant: "destructive", title: "Failed", description: "Could not reset password." });
    }
  }

  function copyUsername() {
    if (agent?.username) {
      navigator.clipboard.writeText(agent.username);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const reassignMutation = useMutation({
    mutationFn: async ({ fromAgentId, toAgentId }: { fromAgentId: number; toAgentId: number }) => {
      const res = await fetch("/api/customers/reassign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromAgentId, toAgentId }),
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as any).error || "Reassignment failed.");
      }
      return res.json() as Promise<{ count: number; message: string }>;
    },
    onSuccess: (data) => {
      toast({ title: "Customers transferred", description: data.message });
      setTransferOpen(false);
      setToAgentId("");
      refetch();
      queryClient.invalidateQueries({ queryKey: ["/api/agents"] });
      queryClient.invalidateQueries({ queryKey: [`/api/agents/${id}/customers`] });
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "Transfer failed", description: err.message });
    },
  });

  function openTransfer() {
    setToAgentId("");
    setTransferOpen(true);
  }

  async function handleTransfer() {
    if (!toAgentId) {
      toast({ variant: "destructive", title: "Select an agent", description: "Please choose a destination agent." });
      return;
    }
    reassignMutation.mutate({ fromAgentId: id, toAgentId: Number(toAgentId) });
  }

  const otherAgents = allAgents?.filter((a) => a.id !== id) ?? [];
  const customerCount = agentCustomers?.length ?? agent?.assignedCustomers ?? 0;

  if (isLoading) return <div className="flex h-64 items-center justify-center text-muted-foreground">Loading…</div>;
  if (!agent) return <div className="flex h-64 items-center justify-center text-muted-foreground">Agent not found</div>;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" asChild>
            <Link href="/agents"><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              {agent.name}
              <Badge variant={agent.isActive ? "default" : "secondary"} className={agent.isActive ? "bg-primary" : ""}>
                {agent.isActive ? "Active" : "Inactive"}
              </Badge>
            </h1>
            <div className="flex items-center gap-2 mt-0.5">
              <p className="text-sm text-muted-foreground font-mono">@{agent.username}</p>
              <button onClick={copyUsername} className="text-muted-foreground hover:text-foreground transition-colors">
                {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2" onClick={openTransfer}>
            <ArrowRightLeft className="h-4 w-4" /> Transfer Customers
          </Button>
          <Button variant="outline" className="gap-2" onClick={openReset}>
            <KeyRound className="h-4 w-4" /> Reset Password
          </Button>
        </div>
      </div>

      {/* Login credentials info card */}
      <div className="rounded-xl border bg-primary/5 border-primary/20 px-5 py-4 flex flex-wrap items-center gap-4 justify-between">
        <div>
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">Agent Login Credentials</p>
          <div className="flex items-center gap-3">
            <div>
              <span className="text-xs text-muted-foreground">Username: </span>
              <span className="font-mono font-semibold text-sm">{agent.username}</span>
            </div>
            <span className="text-muted-foreground">·</span>
            <span className="text-xs text-muted-foreground italic">Password known only to agent (or reset below)</span>
          </div>
        </div>
        <Button size="sm" className="gap-2" onClick={openReset}>
          <KeyRound className="h-3.5 w-3.5" /> Reset Password
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Mobile</p>
                <p className="text-sm text-muted-foreground">{agent.mobile}</p>
              </div>
            </div>
            {agent.email && (
              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Email</p>
                  <p className="text-sm text-muted-foreground">{agent.email}</p>
                </div>
              </div>
            )}
            <div className="flex items-start gap-3">
              <Users className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Assigned Customers</p>
                <p className="text-sm text-muted-foreground">{agent.assignedCustomers || 0}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <IndianRupee className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Total Collected</p>
                <p className="text-sm text-muted-foreground">{formatCurrency(agent.totalCollected || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Performance Overview</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="space-y-1 border rounded-lg p-4 bg-muted/50">
              <p className="text-sm text-muted-foreground">Total Collected</p>
              <p className="text-2xl font-bold text-primary">{formatCurrency(performance?.totalCollected || 0)}</p>
            </div>
            <div className="space-y-1 border rounded-lg p-4 bg-muted/50">
              <p className="text-sm text-muted-foreground">Collection Rate</p>
              <p className="text-2xl font-bold">{performance?.collectionRate?.toFixed(1) || 0}%</p>
            </div>
            <div className="col-span-2 h-[250px] mt-4">
              {performance?.monthlyBreakdown && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={performance.monthlyBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="month" tick={{ fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v) => `₹${(v as number) / 1000}k`} tick={{ fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} cursor={{ fill: "var(--muted)" }} />
                    <Bar dataKey="amount" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Reset Password Dialog */}
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary" /> Reset Password for {agent.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="rounded-lg bg-muted/50 border px-4 py-3">
              <p className="text-xs text-muted-foreground">Username</p>
              <p className="font-mono font-semibold">{agent.username}</p>
            </div>
            <div className="space-y-2">
              <Label>New Password <span className="text-destructive">*</span></Label>
              <div className="relative">
                <Input
                  type={showPwd ? "text" : "password"}
                  placeholder="Min. 6 characters"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPwd((v) => !v)}
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Share the new password with the agent so they can log in on the app or website.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button onClick={handleReset} disabled={updateAgent.isPending}>
              {updateAgent.isPending ? "Saving…" : "Reset Password"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transfer Customers Dialog */}
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-primary" /> Transfer Customers
            </DialogTitle>
            <DialogDescription>
              Move all {customerCount > 0 ? customerCount : ""} customer{customerCount !== 1 ? "s" : ""} currently assigned to{" "}
              <span className="font-semibold text-foreground">{agent.name}</span> to another agent.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="rounded-lg bg-muted/50 border px-4 py-3 space-y-1">
              <p className="text-xs text-muted-foreground">From agent</p>
              <p className="font-semibold">{agent.name}</p>
              <p className="text-xs text-muted-foreground font-mono">@{agent.username} · {customerCount} customer{customerCount !== 1 ? "s" : ""}</p>
            </div>

            <div className="space-y-2">
              <Label>Transfer to <span className="text-destructive">*</span></Label>
              <Select value={toAgentId} onValueChange={setToAgentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select destination agent…" />
                </SelectTrigger>
                <SelectContent>
                  {otherAgents.length === 0 ? (
                    <div className="px-3 py-2 text-sm text-muted-foreground">No other agents available</div>
                  ) : (
                    otherAgents.map((a) => (
                      <SelectItem key={a.id} value={String(a.id)}>
                        <span className="font-medium">{a.name}</span>
                        <span className="text-muted-foreground ml-1.5 text-xs">@{a.username}</span>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                All customers from {agent.name} will be reassigned to the selected agent. This cannot be undone automatically.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setTransferOpen(false)} disabled={reassignMutation.isPending}>
              Cancel
            </Button>
            <Button
              onClick={handleTransfer}
              disabled={reassignMutation.isPending || !toAgentId || customerCount === 0}
              className="gap-2"
            >
              {reassignMutation.isPending ? "Transferring…" : `Transfer ${customerCount > 0 ? customerCount : ""} Customer${customerCount !== 1 ? "s" : ""}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
