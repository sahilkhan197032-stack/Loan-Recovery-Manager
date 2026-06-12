import { pgTable, serial, integer, real, text, timestamp } from "drizzle-orm/pg-core";
import { customersTable } from "./customers";

export const nocTable = pgTable("noc_documents", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => customersTable.id, { onDelete: "cascade" }),
  certificateNumber: text("certificate_number").notNull().unique(),
  customerName: text("customer_name").notNull(),
  fatherName: text("father_name"),
  customerMobile: text("customer_mobile"),
  customerAddress: text("customer_address"),
  loanId: text("loan_id").notNull(),
  loanAmount: real("loan_amount").notNull(),
  totalEmis: integer("total_emis").notNull(),
  loanStartDate: text("loan_start_date").notNull(),
  loanEndDate: text("loan_end_date").notNull(),
  clearedDate: text("cleared_date").notNull(),
  generatedAt: timestamp("generated_at", { withTimezone: true }).notNull().defaultNow(),
  generatedBy: text("generated_by"),
});

export type NocDocument = typeof nocTable.$inferSelect;
