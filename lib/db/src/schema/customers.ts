import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { agentsTable } from "./agents";

export const customersTable = pgTable("customers", {
  id: serial("id").primaryKey(),
  loanId: text("loan_id").notNull().unique(),
  name: text("name").notNull(),
  fileNumber: text("file_number"),
  fatherName: text("father_name"),
  mobile: text("mobile").notNull(),
  address: text("address"),
  dob: text("dob"),
  photoUrl: text("photo_url"),
  aadhaarUrl: text("aadhaar_url"),
  panUrl: text("pan_url"),
  signatureUrl: text("signature_url"),
  fileNumber: text("file_number"),
  // Device / product info
  deviceName: text("device_name"),
  deviceMobile: text("device_mobile"),
  imeiNumber: text("imei_number"),
  cashMemoUrl: text("cash_memo_url"),
  // Loan details
  loanAmount: real("loan_amount").notNull(),
  emiAmount: real("emi_amount").notNull(),
  fullAmount: real("full_amount"),
  downPayment: real("down_payment"),
  loanStartDate: text("loan_start_date").notNull(),
  loanEndDate: text("loan_end_date").notNull(),
  emiDueDate: integer("emi_due_date").notNull(),
  status: text("status").notNull().default("active"),
  agentId: integer("agent_id").references(() => agentsTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertCustomerSchema = createInsertSchema(customersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Customer = typeof customersTable.$inferSelect;
