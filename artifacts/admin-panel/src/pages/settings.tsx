import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Check, Copy, RefreshCw, ShieldCheck, UserPlus, KeyRound } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function generatePassword(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `Ayij@${digits}`;
}

export default function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();

  // Change password state
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [changingPwd, setChangingPwd] = useState(false);

  // Create HR state
  const [hrName, setHrName] = useState("");
  const [hrUsername, setHrUsername] = useState("");
  const [hrPassword, setHrPassword] = useState(generatePassword());
  const [creatingHr, setCreatingHr] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [hrCreated, setHrCreated] = useState<{ username: string; password: string } | null>(null);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    });
  };

  const handleChangePassword = async () => {
    if (!currentPwd || !newPwd || !confirmPwd) {
      toast({ variant: "destructive", title: "All fields required" });
      return;
    }
    if (newPwd !== confirmPwd) {
      toast({ variant: "destructive", title: "Passwords don't match", description: "New password and confirm must be the same." });
      return;
    }
    if (newPwd.length < 6) {
      toast({ variant: "destructive", title: "Password too short", description: "Minimum 6 characters." });
      return;
    }
    setChangingPwd(true);
    try {
      const res = await fetch("/api/me/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword: currentPwd, newPassword: newPwd }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed");
      }
      toast({ title: "Password changed", description: "Your password has been updated successfully." });
      setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
    } catch (e: any) {
      toast({ variant: "destructive", title: "Error", description: e.message || "Current password may be incorrect." });
    } finally {
      setChangingPwd(false);
    }
  };

  const handleCreateHr = async () => {
    if (!hrName.trim() || !hrUsername.trim() || !hrPassword) {
      toast({ variant: "destructive", title: "All fields required" });
      return;
    }
    setCreatingHr(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: hrName.trim(), username: hrUsername.trim(), password: hrPassword, role: "hr" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed");
      }
      setHrCreated({ username: hrUsername, password: hrPassword });
      setHrName(""); setHrUsername(""); setHrPassword(generatePassword());
      toast({ title: "HR account created successfully" });
    } catch (e: any) {
      toast({ variant: "destructive", title: "Error", description: e.message || "Username may already exist." });
    } finally {
      setCreatingHr(false);
    }
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account and system configuration</p>
      </div>

      {/* Current Account Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Current Account
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b">
            <div>
              <p className="text-xs text-muted-foreground">Full Name</p>
              <p className="font-medium">{user?.name || "—"}</p>
            </div>
          </div>
          <div className="flex items-center justify-between py-2 border-b">
            <div>
              <p className="text-xs text-muted-foreground">Username / Login ID</p>
              <p className="font-mono font-semibold">{user?.username}</p>
            </div>
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-xs text-muted-foreground">Role</p>
              <Badge variant="default" className="bg-primary mt-1">
                {(user?.role as string) === "admin" ? "Administrator" : (user?.role as string) === "hr" ? "HR Manager" : user?.role}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            Change Password
          </CardTitle>
          <CardDescription>Update your login password</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>Current Password</Label>
            <Input
              type="password"
              placeholder="Enter current password"
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>New Password</Label>
            <Input
              type="password"
              placeholder="Minimum 6 characters"
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Confirm New Password</Label>
            <Input
              type="password"
              placeholder="Repeat new password"
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
            />
          </div>
          <Button onClick={handleChangePassword} disabled={changingPwd}>
            {changingPwd ? "Updating…" : "Change Password"}
          </Button>
        </CardContent>
      </Card>

      {/* Create HR User — admin only */}
      {(user?.role as string) === "admin" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-primary" />
              Create HR Account
            </CardTitle>
            <CardDescription>
              HR users can view customers, collections, and reports but cannot manage agents.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input
                placeholder="HR Manager name"
                value={hrName}
                onChange={(e) => setHrName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Username (Login ID)</Label>
              <Input
                placeholder="e.g. hr.manager"
                value={hrUsername}
                onChange={(e) => setHrUsername(e.target.value)}
                autoCapitalize="none"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Password</Label>
              <div className="flex items-center gap-2">
                <Input
                  value={hrPassword}
                  onChange={(e) => setHrPassword(e.target.value)}
                  className="font-mono"
                />
                <Button variant="outline" size="icon" onClick={() => setHrPassword(generatePassword())} title="Generate new">
                  <RefreshCw className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" onClick={() => copyToClipboard(hrPassword, "hrpwd")} title="Copy">
                  {copiedField === "hrpwd" ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            {hrCreated && (
              <div className="rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 p-4 space-y-2">
                <p className="text-sm font-semibold text-green-800 dark:text-green-300">HR account created!</p>
                <p className="text-xs">
                  Username: <code className="font-mono font-bold">{hrCreated.username}</code>
                </p>
                <p className="text-xs">
                  Password: <code className="font-mono font-bold">{hrCreated.password}</code>
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-400">Save these credentials — password cannot be retrieved later.</p>
              </div>
            )}

            <Separator />
            <Button onClick={handleCreateHr} disabled={creatingHr}>
              {creatingHr ? "Creating…" : "Create HR Account"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Credentials Reference */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">System Credentials Reference</CardTitle>
          <CardDescription>Default login credentials for the system</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="rounded-md bg-muted/60 p-4 space-y-2 font-mono text-xs">
            <p className="font-sans text-xs text-muted-foreground uppercase tracking-wide mb-3">Admin Panel</p>
            <p>Admin: <strong>admin</strong> / <strong>admin123</strong></p>
            <Separator className="my-2" />
            <p className="font-sans text-xs text-muted-foreground uppercase tracking-wide mb-3">Agent Mobile App</p>
            <p>rajan / <strong>agent123</strong></p>
            <p>priya / <strong>agent123</strong></p>
            <p>mohan / <strong>agent123</strong></p>
          </div>
          <p className="text-xs text-muted-foreground">
            New agents get auto-generated credentials when created via the Agents page.
            Their login ID and password are shown at creation time.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
