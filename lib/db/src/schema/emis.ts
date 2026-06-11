import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { customersTable } from "./customers";
import { agentsTable } from "./agents";

export const emisTable = pgTable("emis", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => customersTable.id),
  emiNumber: integer("emi_number").notNull(),
  dueDate: text("due_date").notNull(),
  amount: real("amount").notNull(),
  status: text("status").notNull().default("pending"),
  paidDate: text("paid_date"),
  paidAmount: real("paid_amount"),
  collectionNote: text("collection_note"),
  proofUrl: text("proof_url"),
  collectedByAgentId: integer("collected_by_agent_id").references(() => agentsTable.id),
  paymentMethod: text("payment_method"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertEmiSchema = createInsertSchema(emisTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertEmi = z.infer<typeof insertEmiSchema>;
export type Emi = typeof emisTable.$inferSelect;
