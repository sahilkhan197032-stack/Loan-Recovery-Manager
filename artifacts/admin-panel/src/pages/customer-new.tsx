import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCreateCustomer, useListAgents } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";
import { queryClient } from "@/lib/queryClient";

const customerSchema = z.object({
  name: z.string().min(2, "Name is required"),
  fatherName: z.string().optional(),
  mobile: z.string().min(10, "Valid mobile number required"),
  address: z.string().optional(),
  dob: z.string().optional(),
  loanAmount: z.coerce.number().min(1000, "Minimum loan amount is 1000"),
  emiAmount: z.coerce.number().min(100, "Minimum EMI is 100"),
  loanStartDate: z.string().min(1, "Start date required"),
  loanEndDate: z.string().min(1, "End date required"),
  emiDueDate: z.coerce.number().min(1).max(31),
  agentId: z.coerce.number().optional().nullable(),
});

export default function CustomerNew() {
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const createCustomer = useCreateCustomer();
  const { data: agents } = useListAgents();

  const form = useForm<z.infer<typeof customerSchema>>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: "",
      fatherName: "",
      mobile: "",
      address: "",
      dob: "",
      loanAmount: 0,
      emiAmount: 0,
      loanStartDate: new Date().toISOString().split("T")[0],
      loanEndDate: "",
      emiDueDate: 1,
      agentId: null,
    },
  });

  function onSubmit(values: z.infer<typeof customerSchema>) {
    createCustomer.mutate(
      { data: values },
      {
        onSuccess: () => {
          toast({ title: "Success", description: "Customer added successfully" });
          queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
          setLocation("/customers");
        },
        onError: () => {
          toast({ variant: "destructive", title: "Error", description: "Failed to add customer" });
        },
      }
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild>
          <Link href="/customers">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <h1 className="text-2xl font-bold tracking-tight">Add New Customer</h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="fatherName" render={({ field }) => (
                <FormItem><FormLabel>Father's Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="mobile" render={({ field }) => (
                <FormItem><FormLabel>Mobile Number</FormLabel><FormControl><Input type="tel" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="dob" render={({ field }) => (
                <FormItem><FormLabel>Date of Birth</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="address" render={({ field }) => (
                <FormItem className="md:col-span-2"><FormLabel>Full Address</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Loan Details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField control={form.control} name="loanAmount" render={({ field }) => (
                <FormItem><FormLabel>Loan Amount (₹)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="emiAmount" render={({ field }) => (
                <FormItem><FormLabel>EMI Amount (₹)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="loanStartDate" render={({ field }) => (
                <FormItem><FormLabel>Loan Start Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="loanEndDate" render={({ field }) => (
                <FormItem><FormLabel>Loan End Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="emiDueDate" render={({ field }) => (
                <FormItem><FormLabel>EMI Due Date (Day of month)</FormLabel><FormControl><Input type="number" min={1} max={31} {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="agentId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Assign Recovery Agent</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value?.toString() || ""}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Agent" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {agents?.map(agent => (
                        <SelectItem key={agent.id} value={agent.id.toString()}>{agent.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button variant="outline" asChild><Link href="/customers">Cancel</Link></Button>
            <Button type="submit" disabled={createCustomer.isPending}>
              {createCustomer.isPending ? "Creating..." : "Save Customer"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
