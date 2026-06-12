import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useLogout } from "@workspace/api-client-react";
import { useTheme } from "@/components/theme-provider";
import {
  LayoutDashboard,
  Users,
  UserSquare2,
  Receipt,
  FileBarChart,
  AlertTriangle,
  LogOut,
  Moon,
  Sun,
  Settings,
  UserCog,
  QrCode,
  Calculator,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { queryClient } from "@/lib/queryClient";

export function Layout({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const { user } = useAuth();
  const logoutMutation = useLogout();
  const { theme, setTheme } = useTheme();

  const isAdmin = user?.role === "admin";
  const isHr = (user?.role as string) === "hr";

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        queryClient.clear();
        window.location.href = "/login";
      },
    });
  };

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/customers", label: "Customers", icon: Users },
    ...(isAdmin || isHr ? [{ href: "/agents", label: "Agents", icon: UserSquare2 }] : []),
    ...(isAdmin ? [{ href: "/hr", label: "HR Users", icon: UserCog }] : []),
    { href: "/collections", label: "Collections", icon: Receipt },
    { href: "/overdue", label: "Overdue", icon: AlertTriangle },
    { href: "/reports", label: "Reports", icon: FileBarChart },
    { href: "/emi-calculator", label: "EMI Calculator", icon: Calculator },
    ...(isAdmin ? [{ href: "/payment-gateways", label: "Payment Gateways", icon: QrCode }] : []),
    ...(isAdmin || isHr ? [{ href: "/settings", label: "Settings", icon: Settings }] : []),
  ];

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40 md:flex-row">
      {/* Sidebar */}
      <aside className="hidden w-64 flex-col border-r bg-sidebar md:flex">
        <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-4 lg:h-[60px] lg:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold text-sidebar-foreground">
            <img src="/ayij-logo.jpeg" alt="Ayij Microfinance" className="h-8 w-8 rounded-full object-cover" />
            <span className="text-sm">Ayij Microfinance</span>
          </Link>
        </div>
        <div className="flex-1 overflow-auto py-2">
          <nav className="grid items-start px-2 text-sm font-medium lg:px-4 gap-1">
            {navItems.map((item) => {
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 transition-all ${
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="mt-auto p-4 border-t border-sidebar-border space-y-1">
          <p className="text-xs text-sidebar-foreground/50">Logged in as</p>
          <p className="text-xs font-semibold text-sidebar-foreground">{user?.username}</p>
          <span className={`inline-block text-[10px] font-medium px-2 py-0.5 rounded-full ${
            isAdmin
              ? "bg-primary/20 text-primary"
              : isHr
              ? "bg-blue-100 text-blue-700"
              : "bg-muted text-muted-foreground"
          }`}>
            {isAdmin ? "Admin" : isHr ? "HR Manager" : user?.role}
          </span>
          <div className="pt-2">
            <a
              href="/privacy-policy"
              className="flex items-center gap-2 text-[11px] text-sidebar-foreground/50 hover:text-sidebar-foreground transition-colors"
            >
              <FileText className="h-3 w-3" />
              Privacy Policy
            </a>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-col flex-1">
        <header className="flex h-14 items-center gap-4 border-b bg-background px-4 lg:h-[60px] lg:px-6 shadow-sm z-10">
          <div className="flex items-center gap-2 md:hidden">
            <img src="/ayij-logo.jpeg" alt="Ayij" className="h-7 w-7 rounded-full object-cover" />
            <span className="font-semibold text-sm">Ayij</span>
          </div>
          <div className="w-full flex-1" />
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              <span className="sr-only">Toggle theme</span>
            </Button>
            <Button variant="ghost" size="icon" onClick={handleLogout} title="Logout" disabled={logoutMutation.isPending}>
              <LogOut className="h-5 w-5" />
              <span className="sr-only">Logout</span>
            </Button>
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
