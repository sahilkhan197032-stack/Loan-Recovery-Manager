import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";

export const companySettingsTable = pgTable("company_settings", {
  id: integer("id").primaryKey().default(1),
  companyName: text("company_name").notNull().default(""),
  mobile: text("mobile"),
  email: text("email"),
  registrationNumber: text("registration_number"),
  cinNumber: text("cin_number"),
  director1Name: text("director1_name"),
  director2Name: text("director2_name"),
  address: text("address"),
  website: text("website"),
  logoUrl: text("logo_url"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CompanySettings = typeof companySettingsTable.$inferSelect;
