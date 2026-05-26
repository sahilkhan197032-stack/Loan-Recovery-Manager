import { 
  useGetDashboardSummary, 
  useGetCollectionTrend, 
  useGetRecentActivity,
  useGetOverdueSummary
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Users, 
  Banknote, 
  TrendingUp, 
  AlertCircle, 
  Wallet,
  Activity
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: summary, isLoading: isSummaryLoading } = useGetDashboardSummary();
  const { data: trend, isLoading: isTrendLoading } = useGetCollectionTrend();
  const { data: activities, isLoading: isActivitiesLoading } = useGetRecentActivity();
  const { data: overdueSummary, isLoading: isOverdueLoading } = useGetOverdueSummary();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard Overview</h1>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Today's Collection</CardTitle>
            <Banknote className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold">{formatCurrency(summary?.todayCollection || 0)}</div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Loans</CardTitle>
            <Wallet className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold">{summary?.totalActiveLoans || 0}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Customers</CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold">{summary?.totalCustomers || 0}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Overdue EMIs</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            {isSummaryLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <div className="text-2xl font-bold text-destructive">{summary?.totalOverdueEmi || 0}</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        {/* Charts */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-muted-foreground" />
              Collection Trend (Last 6 Months)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isTrendLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trend} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis 
                      dataKey="month" 
                      tick={{ fill: "var(--muted-foreground)" }} 
                      axisLine={false} 
                      tickLine={false} 
                    />
                    <YAxis 
                      tickFormatter={(value) => `₹${value / 1000}k`} 
                      tick={{ fill: "var(--muted-foreground)" }} 
                      axisLine={false} 
                      tickLine={false} 
                    />
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="amount" 
                      stroke="var(--primary)" 
                      strokeWidth={3} 
                      dot={{ r: 4, fill: "var(--primary)" }} 
                      activeDot={{ r: 6 }} 
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Overdue Breakdown */}
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-muted-foreground" />
              Overdue Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isOverdueLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">&lt; 7 Days</span>
                    <span className="text-muted-foreground">{overdueSummary?.lessThan7Days || 0} EMIs</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div 
                      className="h-full bg-yellow-500 rounded-full" 
                      style={{ width: `${(overdueSummary?.lessThan7Days || 0) / (overdueSummary?.total || 1) * 100}%` }}
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">7 - 30 Days</span>
                    <span className="text-muted-foreground">{overdueSummary?.between7And30Days || 0} EMIs</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div 
                      className="h-full bg-orange-500 rounded-full" 
                      style={{ width: `${(overdueSummary?.between7And30Days || 0) / (overdueSummary?.total || 1) * 100}%` }}
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">&gt; 30 Days</span>
                    <span className="text-muted-foreground">{overdueSummary?.moreThan30Days || 0} EMIs</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div 
                      className="h-full bg-destructive rounded-full" 
                      style={{ width: `${(overdueSummary?.moreThan30Days || 0) / (overdueSummary?.total || 1) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Total Overdue Amount</span>
                    <span className="text-lg font-bold text-destructive">
                      {formatCurrency(overdueSummary?.totalAmount || 0)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-muted-foreground" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isActivitiesLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : activities?.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No recent activity</div>
          ) : (
            <div className="space-y-4">
              {activities?.map((activity) => (
                <div key={activity.id} className="flex items-start gap-4 pb-4 border-b last:border-0 last:pb-0">
                  <div className={`p-2 rounded-full mt-0.5 ${
                    activity.type === 'payment' ? 'bg-primary/10 text-primary' :
                    activity.type === 'overdue' ? 'bg-destructive/10 text-destructive' :
                    'bg-blue-500/10 text-blue-500'
                  }`}>
                    {activity.type === 'payment' && <Banknote className="h-4 w-4" />}
                    {activity.type === 'overdue' && <AlertCircle className="h-4 w-4" />}
                    {(activity.type === 'new_customer' || activity.type === 'agent_assigned') && <Users className="h-4 w-4" />}
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium leading-none">{activity.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {activity.customerName} {activity.loanId ? `(${activity.loanId})` : ''}
                    </p>
                  </div>
                  <div className="text-right space-y-1">
                    {activity.amount && (
                      <p className={`text-sm font-medium ${activity.type === 'overdue' ? 'text-destructive' : ''}`}>
                        {formatCurrency(activity.amount)}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(activity.timestamp), 'dd MMM, HH:mm')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
