import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { Layout } from "@/components/layout";
import { queryClient } from "@/lib/queryClient";
import NotFound from "@/pages/not-found";
import { useEffect } from "react";

import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Customers from "@/pages/customers";
import CustomerNew from "@/pages/customer-new";
import CustomerDetail from "@/pages/customer-detail";
import CustomerEdit from "@/pages/customer-edit";
import Agents from "@/pages/agents";
import AgentDetail from "@/pages/agent-detail";
import Hr from "@/pages/hr";
import Collections from "@/pages/collections";
import Reports from "@/pages/reports";
import Overdue from "@/pages/overdue";
import Settings from "@/pages/settings";
import PaymentGateways from "@/pages/payment-gateways";
import EmiCalculator from "@/pages/emi-calculator";
import PrivacyPolicy from "@/pages/privacy-policy";

function ProtectedRoute({
  component: Component,
  adminOnly = false,
}: {
  component: React.ComponentType;
  adminOnly?: boolean;
}) {
  const { user, isLoading } = useAuth();
  const [_, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !user) setLocation("/login");
    if (!isLoading && user && adminOnly && user.role !== "admin") setLocation("/");
  }, [user, isLoading, setLocation, adminOnly]);

  if (isLoading) return <div className="flex h-screen items-center justify-center">Loading…</div>;
  if (!user) return null;
  if (adminOnly && user.role !== "admin") return null;

  return (
    <Layout>
      <Component />
    </Layout>
  );
}

function Router() {
  const { user, isLoading } = useAuth();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && user && location === "/login") setLocation("/");
  }, [user, isLoading, setLocation, location]);

  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/privacy-policy" component={PrivacyPolicy} />

      <Route path="/">
        <ProtectedRoute component={Dashboard} />
      </Route>

      <Route path="/customers">
        <ProtectedRoute component={Customers} />
      </Route>
      <Route path="/customers/new">
        <ProtectedRoute component={CustomerNew} />
      </Route>
      <Route path="/customers/:id/edit">
        <ProtectedRoute component={CustomerEdit} />
      </Route>
      <Route path="/customers/:id">
        <ProtectedRoute component={CustomerDetail} />
      </Route>

      <Route path="/agents">
        <ProtectedRoute component={Agents} />
      </Route>
      <Route path="/agents/:id">
        <ProtectedRoute component={AgentDetail} />
      </Route>

      <Route path="/hr">
        <ProtectedRoute component={Hr} adminOnly />
      </Route>

      <Route path="/collections">
        <ProtectedRoute component={Collections} />
      </Route>

      <Route path="/reports">
        <ProtectedRoute component={Reports} />
      </Route>

      <Route path="/overdue">
        <ProtectedRoute component={Overdue} />
      </Route>

      <Route path="/settings">
        <ProtectedRoute component={Settings} />
      </Route>

      <Route path="/payment-gateways">
        <ProtectedRoute component={PaymentGateways} adminOnly />
      </Route>

      <Route path="/emi-calculator">
        <ProtectedRoute component={EmiCalculator} />
      </Route>

      <Route>
        <Layout>
          <NotFound />
        </Layout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="ayij-theme">
        <AuthProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
