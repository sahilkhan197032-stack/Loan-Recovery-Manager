import { useRoute, Link } from "wouter";
import { useGetAgent, useGetAgentPerformance } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Phone, Mail, Users, IndianRupee } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function AgentDetail() {
  const [, params] = useRoute("/agents/:id");
  const id = Number(params?.id);
  
  const { data: agent, isLoading } = useGetAgent(id, { query: { enabled: !!id } as any });
  const { data: performance } = useGetAgentPerformance(id, { query: { enabled: !!id } as any });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
  };

  if (isLoading) return <div>Loading...</div>;
  if (!agent) return <div>Agent not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href="/agents"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            {agent.name}
            <Badge variant={agent.isActive ? 'default' : 'secondary'}>{agent.isActive ? 'Active' : 'Inactive'}</Badge>
          </h1>
          <p className="text-muted-foreground font-mono">{agent.username}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <div><p className="text-sm font-medium">Mobile</p><p className="text-sm text-muted-foreground">{agent.mobile}</p></div>
            </div>
            {agent.email && (
              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div><p className="text-sm font-medium">Email</p><p className="text-sm text-muted-foreground">{agent.email}</p></div>
              </div>
            )}
            <div className="flex items-start gap-3">
              <Users className="h-4 w-4 mt-0.5 text-muted-foreground" />
              <div><p className="text-sm font-medium">Assigned Customers</p><p className="text-sm text-muted-foreground">{agent.assignedCustomers || 0}</p></div>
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
                    <YAxis tickFormatter={(v) => `₹${v/1000}k`} tick={{ fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} cursor={{ fill: 'var(--muted)' }} />
                    <Bar dataKey="amount" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
