import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLogin } from "@workspace/api-client-react";
import { useLocation } from "wouter";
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

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export default function Login() {
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const loginMutation = useLogin();

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  function onSubmit(values: z.infer<typeof loginSchema>) {
    loginMutation.mutate(
      { data: values },
      {
        onSuccess: async (data) => {
          if ((data as any)?.user?.role === "agent") {
            // Clear the session cookie the API just set — agents should only use the mobile app
            await fetch("/api/auth/logout", { method: "POST" });
            toast({
              variant: "destructive",
              title: "Access Denied",
              description: "Field agents must use the mobile app, not the website.",
            });
            return;
          }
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
