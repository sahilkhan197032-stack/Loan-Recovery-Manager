import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLogin } from "@workspace/api-client-react";
import { startAuthentication } from "@simplewebauthn/browser";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Fingerprint, Loader2 } from "lucide-react";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export default function Login() {
  const { toast } = useToast();
  const loginMutation = useLogin();
  const [fingerprintLoading, setFingerprintLoading] = useState(false);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  function onSubmit(values: z.infer<typeof loginSchema>) {
    loginMutation.mutate(
      { data: values },
      {
        onSuccess: async () => {
          window.location.href = "/";
        },
        onError: () => {
          toast({
            variant: "destructive",
            title: "Login Failed",
            description: "Invalid credentials. Please try again.",
          });
        },
      }
    );
  }

  async function handleFingerprint() {
    setFingerprintLoading(true);
    try {
      const username = form.getValues("username").trim();

      const beginRes = await fetch("/api/auth/webauthn/login/begin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(username ? { username } : {}),
      });

      if (!beginRes.ok) {
        const data = await beginRes.json().catch(() => ({}));
        throw new Error(data.error || "Failed to start fingerprint login");
      }

      const options = await beginRes.json();

      let credential;
      try {
        credential = await startAuthentication({ optionsJSON: options });
      } catch (e: any) {
        if (e.name === "NotAllowedError") {
          toast({ variant: "destructive", title: "Fingerprint cancelled", description: "Authentication was cancelled or not allowed." });
          return;
        }
        if (e.name === "NotSupportedError" || e.name === "SecurityError") {
          toast({ variant: "destructive", title: "Not supported", description: "Fingerprint login is not supported on this device or browser." });
          return;
        }
        throw e;
      }

      const finishRes = await fetch("/api/auth/webauthn/login/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ credential }),
      });

      if (!finishRes.ok) {
        const data = await finishRes.json().catch(() => ({}));
        throw new Error(data.error || "Fingerprint verification failed");
      }

      window.location.href = "/";
    } catch (e: any) {
      toast({
        variant: "destructive",
        title: "Fingerprint Login Failed",
        description: e.message || "Could not verify fingerprint. Please use password.",
      });
    } finally {
      setFingerprintLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-3">
            <img
              src="/ayij-logo.jpeg"
              alt="Ayij Microfinance"
              className="h-16 w-16 rounded-full object-cover shadow-md"
            />
            <div className="flex flex-col">
              <span className="text-2xl font-bold text-foreground leading-tight">Ayij</span>
              <span className="text-sm text-muted-foreground uppercase tracking-widest leading-none">
                Microfinance Pvt Ltd
              </span>
            </div>
          </div>
        </div>

        <Card className="shadow-lg border-muted/60">
          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-2xl font-semibold">Admin Login</CardTitle>
            <CardDescription>Enter your credentials to access the system</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Username</FormLabel>
                      <FormControl>
                        <Input placeholder="admin" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••••" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full mt-6"
                  disabled={loginMutation.isPending}
                >
                  {loginMutation.isPending ? "Logging in..." : "Login"}
                </Button>
              </form>
            </Form>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-muted" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">or</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full gap-2"
              onClick={handleFingerprint}
              disabled={fingerprintLoading}
            >
              {fingerprintLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Fingerprint className="h-4 w-4 text-primary" />
              )}
              {fingerprintLoading ? "Verifying fingerprint…" : "Login with Fingerprint"}
            </Button>

            <p className="text-xs text-center text-muted-foreground mt-2">
              Enter username above to use your registered fingerprint
            </p>

            <div className="mt-4 rounded-md bg-muted/60 p-3 text-xs text-muted-foreground space-y-1">
              <p className="font-semibold text-foreground/70">Default credentials</p>
              <p>Admin: <code className="font-mono">admin</code> / <code className="font-mono">admin123</code></p>
              <p>HR: create via Settings after login</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
