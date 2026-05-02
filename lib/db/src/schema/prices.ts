import { pgTable, serial, text, numeric, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const priceReportsTable = pgTable("price_reports", {
  id: serial("id").primaryKey(),
  commodity: text("commodity").notNull(),
  unit: text("unit").notNull(),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  state: text("state").notNull(),
  lga: text("lga").notNull(),
  reporterId: integer("reporter_id"),
  verifiedCount: integer("verified_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPriceReportSchema = createInsertSchema(priceReportsTable).omit({ id: true, createdAt: true, verifiedCount: true });
export type InsertPriceReport = z.infer<typeof insertPriceReportSchema>;
export type PriceReport = typeof priceReportsTable.$inferSelect;
