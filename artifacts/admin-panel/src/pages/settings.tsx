import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Check, Copy, RefreshCw, ShieldCheck, UserPlus, KeyRound, Building2, ImagePlus, X, Fingerprint, Trash2, Loader2, Usb, ScanLine } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useGetCompanySettings, useUpdateCompanySettings } from "@workspace/api-client-react";
import { startRegistration } from "@simplewebauthn/browser";
import { detectRDDevice, captureFingerprint, type RDDeviceInfo } from "@/lib/rdservice";

function generatePassword(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `Ayij@${digits}`;
}

interface StoredCredential {
  id: number;
  deviceName: string | null;
  createdAt: string;
}

export default function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const isAdmin = (user?.role as string) === "admin";

  // ── Company Profile ──────────────────────────────────────────
  const { data: company, isLoading: companyLoading } = useGetCompanySettings();
  const updateCompany = useUpdateCompanySettings();
  const [companyForm, setCompanyForm] = useState({
    companyName: "",
    mobile: "",
    email: "",
    registrationNumber: "",
    cinNumber: "",
    director1Name: "",
    director2Name: "",
    address: "",
    website: "",
    logoUrl: "",
  });
  const [companyDirty, setCompanyDirty] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (company) {
      setCompanyForm({
        companyName: company.companyName ?? "",
        mobile: company.mobile ?? "",
        email: company.email ?? "",
        registrationNumber: company.registrationNumber ?? "",
        cinNumber: company.cinNumber ?? "",
        director1Name: company.director1Name ?? "",
        director2Name: company.director2Name ?? "",
        address: company.address ?? "",
        website: company.website ?? "",
        logoUrl: company.logoUrl ?? "",
      });
    }
  }, [company]);

  const handleCompanyChange = (field: string, value: string) => {
    setCompanyForm((f) => ({ ...f, [field]: value }));
    setCompanyDirty(true);
  };

  const handleCompanySave = async () => {
    if (!companyForm.companyName.trim()) {
      toast({ variant: "destructive", title: "Company name is required" });
      return;
    }
    try {
      await updateCompany.mutateAsync({
        data: {
          companyName: companyForm.companyName.trim(),
          mobile: companyForm.mobile.trim() || undefined,
          email: companyForm.email.trim() || undefined,
          registrationNumber: companyForm.registrationNumber.trim() || undefined,
          cinNumber: companyForm.cinNumber.trim() || undefined,
          director1Name: companyForm.director1Name.trim() || undefined,
          director2Name: companyForm.director2Name.trim() || undefined,
          address: companyForm.address.trim() || undefined,
          website: companyForm.website.trim() || undefined,
          logoUrl: companyForm.logoUrl || undefined,
        },
      });
      setCompanyDirty(false);
      toast({ title: "Company profile saved" });
    } catch {
      toast({ variant: "destructive", title: "Failed to save company profile" });
    }
  };

  // ── Change Password ─────────────────────────────────────────
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [changingPwd, setChangingPwd] = useState(false);

  const handleChangePassword = async () => {
    if (!currentPwd || !newPwd || !confirmPwd) {
      toast({ variant: "destructive", title: "All fields required" });
      return;
    }
    if (newPwd !== confirmPwd) {
      toast({ variant: "destructive", title: "Passwords don't match" });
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
      toast({ title: "Password changed successfully" });
      setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
    } catch (e: any) {
      toast({ variant: "destructive", title: "Error", description: e.message || "Current password may be incorrect." });
    } finally {
      setChangingPwd(false);
    }
  };

  // ── Fingerprint (WebAuthn) — admin only ──────────────────────
  const [credentials, setCredentials] = useState<StoredCredential[]>([]);
  const [credsLoading, setCredsLoading] = useState(false);
  const [registeringFp, setRegisteringFp] = useState(false);
  const [newDeviceName, setNewDeviceName] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadCredentials = async () => {
    setCredsLoading(true);
    try {
      const res = await fetch("/api/auth/webauthn/credentials", { credentials: "include" });
      if (res.ok) setCredentials(await res.json());
    } catch {}
    finally { setCredsLoading(false); }
  };

  useEffect(() => {
    if (isAdmin) loadCredentials();
  }, [isAdmin]);

  const handleRegisterFingerprint = async () => {
    setRegisteringFp(true);
    try {
      const beginRes = await fetch("/api/auth/webauthn/register/begin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (!beginRes.ok) {
        const d = await beginRes.json().catch(() => ({}));
        throw new Error(d.error || "Failed to start registration");
      }
      const options = await beginRes.json();

      let credential;
      try {
        credential = await startRegistration({ optionsJSON: options });
      } catch (e: any) {
        if (e.name === "NotAllowedError") {
          toast({ variant: "destructive", title: "Cancelled", description: "Fingerprint registration was cancelled." });
          return;
        }
        if (e.name === "InvalidStateError") {
          toast({ variant: "destructive", title: "Already registered", description: "This device is already registered." });
          return;
        }
        throw e;
      }

      const finishRes = await fetch("/api/auth/webauthn/register/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ credential, deviceName: newDeviceName.trim() || undefined }),
      });
      if (!finishRes.ok) {
        const d = await finishRes.json().catch(() => ({}));
        throw new Error(d.error || "Verification failed");
      }

      toast({ title: "Fingerprint registered!", description: "You can now login with your fingerprint." });
      setNewDeviceName("");
      await loadCredentials();
    } catch (e: any) {
      toast({ variant: "destructive", title: "Registration failed", description: e.message || "Could not register fingerprint." });
    } finally {
      setRegisteringFp(false);
    }
  };

  const handleDeleteCredential = async (id: number) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/auth/webauthn/credentials/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Delete failed");
      setCredentials((prev) => prev.filter((c) => c.id !== id));
      toast({ title: "Fingerprint removed" });
    } catch {
      toast({ variant: "destructive", title: "Failed to remove fingerprint" });
    } finally {
      setDeletingId(null);
    }
  };

  // ── RD Service (Mantra / Morpho hardware) — admin only ───────
  const [rdCreds, setRdCreds] = useState<Array<{
    id: number; deviceName: string | null; deviceModel: string | null; quality: number | null; createdAt: string;
  }>>([]);
  const [rdCredsLoading, setRdCredsLoading] = useState(false);
  const [rdDetecting, setRdDetecting] = useState(false);
  const [rdDetectedDevice, setRdDetectedDevice] = useState<RDDeviceInfo | null>(null);
  const [rdCapturing, setRdCapturing] = useState(false);
  const [rdStatus, setRdStatus] = useState("");
  const [rdDeviceName, setRdDeviceName] = useState("");
  const [rdDeletingId, setRdDeletingId] = useState<number | null>(null);

  const loadRdCreds = async () => {
    setRdCredsLoading(true);
    try {
      const res = await fetch("/api/auth/rdservice/credentials", { credentials: "include" });
      if (res.ok) setRdCreds(await res.json());
    } catch {}
    finally { setRdCredsLoading(false); }
  };

  useEffect(() => { if (isAdmin) loadRdCreds(); }, [isAdmin]);

  const handleDetectRdDevice = async () => {
    setRdDetecting(true);
    setRdDetectedDevice(null);
    setRdStatus("Searching for device…");
    try {
      const device = await detectRDDevice();
      if (!device) {
        setRdStatus("No device found. Ensure Mantra/Morpho RD Service is running.");
        toast({ variant: "destructive", title: "Device not found", description: "Connect your Mantra or Morpho scanner and ensure the RD Service is installed and running." });
        return;
      }
      setRdDetectedDevice(device);
      setRdStatus(`${device.brand} ${device.model} ready`);
      toast({ title: `${device.brand} ${device.model} detected`, description: `Serial: ${device.serialNo}` });
    } catch (e: any) {
      setRdStatus("");
      toast({ variant: "destructive", title: "Detection failed", description: e.message });
    } finally {
      setRdDetecting(false);
    }
  };

  const handleRdEnroll = async () => {
    if (!rdDetectedDevice) {
      toast({ variant: "destructive", title: "No device detected", description: "Click 'Detect Device' first." });
      return;
    }
    setRdCapturing(true);
    setRdStatus("Place your finger on the scanner…");
    try {
      const capture = await captureFingerprint(rdDetectedDevice);
      if (capture.quality < 30) {
        toast({ variant: "destructive", title: "Poor quality", description: `Score ${capture.quality}/100. Try with a clean, dry finger.` });
        setRdStatus("Poor quality — try again");
        return;
      }
      setRdStatus("Saving fingerprint…");
      const res = await fetch("/api/auth/rdservice/enroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          isoTemplate: capture.isoTemplate,
          deviceName: rdDeviceName.trim() || undefined,
          deviceModel: `${rdDetectedDevice.brand} ${rdDetectedDevice.model}`,
          quality: capture.quality,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Enrolment failed");
      }
      toast({ title: "Fingerprint enrolled!", description: `Quality: ${capture.quality}/100` });
      setRdDeviceName("");
      setRdStatus(`${rdDetectedDevice.brand} ${rdDetectedDevice.model} ready`);
      await loadRdCreds();
    } catch (e: any) {
      setRdStatus("Enrolment failed — try again");
      toast({ variant: "destructive", title: "Enrolment failed", description: e.message });
    } finally {
      setRdCapturing(false);
    }
  };

  const handleDeleteRdCred = async (id: number) => {
    setRdDeletingId(id);
    try {
      const res = await fetch(`/api/auth/rdservice/credentials/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Delete failed");
      setRdCreds((p) => p.filter((c) => c.id !== id));
      toast({ title: "Fingerprint removed" });
    } catch { toast({ variant: "destructive", title: "Failed to remove" }); }
    finally { setRdDeletingId(null); }
  };

  // ── Create HR User ──────────────────────────────────────────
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

        {/* Company Profile — admin only */}
        {isAdmin && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Building2 className="h-4 w-4 text-primary" />
                Company Profile
              </CardTitle>
              <CardDescription>
                Your company details used across the system
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {companyLoading ? (
                <p className="text-sm text-muted-foreground">Loading…</p>
              ) : (
                <>
                  {/* Logo upload */}
                  <div className="space-y-2">
                    <Label>Company Logo</Label>
                    <div className="flex items-center gap-4">
                      {companyForm.logoUrl ? (
                        <div className="relative">
                          <img
                            src={companyForm.logoUrl}
                            alt="Company logo"
                            className="h-16 w-16 rounded-lg object-contain border bg-white p-1"
                          />
                          <button
                            type="button"
                            onClick={() => { handleCompanyChange("logoUrl", ""); }}
                            className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-16 w-16 rounded-lg border-2 border-dashed flex items-center justify-center text-muted-foreground bg-muted/30">
                          <ImagePlus className="h-6 w-6" />
                        </div>
                      )}
                      <div className="space-y-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => logoInputRef.current?.click()}
                          className="gap-2"
                        >
                          <ImagePlus className="h-4 w-4" />
                          {companyForm.logoUrl ? "Change Logo" : "Upload Logo"}
                        </Button>
                        <p className="text-xs text-muted-foreground">PNG, JPG up to 2 MB. Shown on NOC PDF.</p>
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/jpg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            if (file.size > 2 * 1024 * 1024) {
                              toast({ variant: "destructive", title: "File too large", description: "Max 2 MB." });
                              return;
                            }
                            const reader = new FileReader();
                            reader.onload = () => {
                              handleCompanyChange("logoUrl", reader.result as string);
                            };
                            reader.readAsDataURL(file);
                            e.target.value = "";
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label>Company Name <span className="text-destructive">*</span></Label>
                      <Input
                        placeholder="e.g. Ayij Microfinance Pvt. Ltd."
                        value={companyForm.companyName}
                        onChange={(e) => handleCompanyChange("companyName", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Mobile Number</Label>
                      <Input
                        placeholder="+91 98765 43210"
                        value={companyForm.mobile}
                        onChange={(e) => handleCompanyChange("mobile", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Email ID</Label>
                      <Input
                        type="email"
                        placeholder="info@ayijmicrofinance.com"
                        value={companyForm.email}
                        onChange={(e) => handleCompanyChange("email", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Registration Number</Label>
                      <Input
                        placeholder="NBFC Reg. No."
                        value={companyForm.registrationNumber}
                        onChange={(e) => handleCompanyChange("registrationNumber", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>CIN Number</Label>
                      <Input
                        placeholder="e.g. U65191MH2020PTC123456"
                        value={companyForm.cinNumber}
                        onChange={(e) => handleCompanyChange("cinNumber", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Director 1 Name</Label>
                      <Input
                        placeholder="Full name of Director 1"
                        value={companyForm.director1Name}
                        onChange={(e) => handleCompanyChange("director1Name", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Director 2 Name</Label>
                      <Input
                        placeholder="Full name of Director 2"
                        value={companyForm.director2Name}
                        onChange={(e) => handleCompanyChange("director2Name", e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Website</Label>
                      <Input
                        placeholder="https://ayijmicrofinance.com"
                        value={companyForm.website}
                        onChange={(e) => handleCompanyChange("website", e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1.5">
                      <Label>Address</Label>
                      <Input
                        placeholder="Office address"
                        value={companyForm.address}
                        onChange={(e) => handleCompanyChange("address", e.target.value)}
                      />
                    </div>
                  </div>
                  <Button
                    onClick={handleCompanySave}
                    disabled={updateCompany.isPending || !companyDirty}
                  >
                    {updateCompany.isPending ? "Saving…" : "Save Company Profile"}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        )}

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

        {/* Fingerprint Login — admin only */}
        {isAdmin && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Fingerprint className="h-4 w-4 text-primary" />
                Fingerprint / Biometric Login
              </CardTitle>
              <CardDescription>
                Register your device fingerprint or Face ID to log in without a password
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Registered devices list */}
              {credsLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading registered devices…
                </div>
              ) : credentials.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Registered devices</p>
                  {credentials.map((cred) => (
                    <div
                      key={cred.id}
                      className="flex items-center justify-between rounded-lg border px-3 py-2.5 bg-muted/30"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Fingerprint className="h-4 w-4 text-primary shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {cred.deviceName || "Unnamed device"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Registered {new Date(cred.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric", month: "short", year: "numeric",
                            })}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive shrink-0"
                        onClick={() => handleDeleteCredential(cred.id)}
                        disabled={deletingId === cred.id}
                      >
                        {deletingId === cred.id
                          ? <Loader2 className="h-4 w-4 animate-spin" />
                          : <Trash2 className="h-4 w-4" />
                        }
                      </Button>
                    </div>
                  ))}
                  <Separator />
                </div>
              ) : (
                <div className="rounded-lg border border-dashed px-4 py-5 text-center">
                  <Fingerprint className="h-8 w-8 mx-auto text-muted-foreground/50 mb-2" />
                  <p className="text-sm text-muted-foreground">No fingerprints registered yet</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Register your device below to enable passwordless login
                  </p>
                </div>
              )}

              {/* Register new device */}
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Device name <span className="text-muted-foreground text-xs font-normal">(optional)</span></Label>
                  <Input
                    placeholder='e.g. "Office Laptop", "iPhone"'
                    value={newDeviceName}
                    onChange={(e) => setNewDeviceName(e.target.value)}
                    disabled={registeringFp}
                  />
                </div>
                <Button
                  onClick={handleRegisterFingerprint}
                  disabled={registeringFp}
                  className="gap-2"
                >
                  {registeringFp ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Waiting for fingerprint…
                    </>
                  ) : (
                    <>
                      <Fingerprint className="h-4 w-4" />
                      Register Fingerprint
                    </>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground">
                  Your browser will prompt you to scan your fingerprint or use Face ID. This only works on devices with a biometric sensor.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Hardware Fingerprint (RD Service) — admin only */}
        {isAdmin && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Usb className="h-4 w-4 text-primary" />
                Hardware Fingerprint (RD Service)
              </CardTitle>
              <CardDescription>
                Enrol your Mantra MFS100, Morpho MSO, Startek, or any standard RD Service fingerprint scanner for passwordless login
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Enrolled list */}
              {rdCredsLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading enrolled fingers…
                </div>
              ) : rdCreds.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Enrolled fingerprints</p>
                  {rdCreds.map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-lg border px-3 py-2.5 bg-muted/30">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ScanLine className="h-4 w-4 text-primary shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">
                            {c.deviceName || "Unnamed"}{c.deviceModel ? <span className="text-muted-foreground font-normal"> — {c.deviceModel}</span> : null}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Quality {c.quality ?? "—"}/100 · {new Date(c.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </p>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive shrink-0"
                        onClick={() => handleDeleteRdCred(c.id)} disabled={rdDeletingId === c.id}>
                        {rdDeletingId === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                      </Button>
                    </div>
                  ))}
                  <Separator />
                </div>
              ) : (
                <div className="rounded-lg border border-dashed px-4 py-5 text-center">
                  <ScanLine className="h-8 w-8 mx-auto text-muted-foreground/50 mb-2" />
                  <p className="text-sm text-muted-foreground">No hardware fingerprints enrolled yet</p>
                </div>
              )}

              {/* Device detection + enrol */}
              <div className="space-y-3">
                {rdDetectedDevice ? (
                  <div className="flex items-center gap-2 rounded-lg border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-950/20 px-3 py-2">
                    <div className="h-2 w-2 rounded-full bg-green-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-green-800 dark:text-green-300">{rdDetectedDevice.brand} {rdDetectedDevice.model}</p>
                      <p className="text-xs text-green-700/70 dark:text-green-400/70">S/N: {rdDetectedDevice.serialNo} · Port {rdDetectedDevice.port}</p>
                    </div>
                    <Button variant="ghost" size="sm" className="ml-auto text-xs shrink-0" onClick={handleDetectRdDevice} disabled={rdDetecting}>
                      Re-scan
                    </Button>
                  </div>
                ) : (
                  <Button variant="outline" className="gap-2 w-full sm:w-auto" onClick={handleDetectRdDevice} disabled={rdDetecting || rdCapturing}>
                    {rdDetecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Usb className="h-4 w-4" />}
                    {rdDetecting ? "Searching…" : "Detect Device"}
                  </Button>
                )}

                {rdStatus && !rdDetectedDevice && (
                  <p className="text-xs text-muted-foreground">{rdStatus}</p>
                )}

                {rdDetectedDevice && (
                  <div className="space-y-2">
                    <div className="space-y-1.5">
                      <Label>Fingerprint name <span className="text-muted-foreground text-xs font-normal">(optional)</span></Label>
                      <Input placeholder='e.g. "Right index"' value={rdDeviceName}
                        onChange={(e) => setRdDeviceName(e.target.value)} disabled={rdCapturing} />
                    </div>
                    <Button onClick={handleRdEnroll} disabled={rdCapturing} className="gap-2">
                      {rdCapturing ? (
                        <><Loader2 className="h-4 w-4 animate-spin" />{rdStatus || "Capturing…"}</>
                      ) : (
                        <><ScanLine className="h-4 w-4" />Scan & Enrol Finger</>
                      )}
                    </Button>
                    {rdCapturing && (
                      <p className="text-xs text-primary animate-pulse">{rdStatus}</p>
                    )}
                  </div>
                )}

                <p className="text-xs text-muted-foreground">
                  Supports Mantra MFS100, Morpho MSO 1300/1350, Startek FM220U, and any standard RD Service device.
                  The RD Service application must be installed and running on this machine.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Create HR User — admin only */}
        {isAdmin && (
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
                  <p className="text-xs">Username: <code className="font-mono font-bold">{hrCreated.username}</code></p>
                  <p className="text-xs">Password: <code className="font-mono font-bold">{hrCreated.password}</code></p>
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
            </p>
          </CardContent>
        </Card>
    </div>
  );
}
