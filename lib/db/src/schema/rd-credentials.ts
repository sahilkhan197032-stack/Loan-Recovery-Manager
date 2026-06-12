import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const rdCredentialsTable = pgTable("rd_credentials", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  isoTemplate: text("iso_template").notNull(),
  deviceName: text("device_name"),
  deviceModel: text("device_model"),
  quality: integer("quality"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
