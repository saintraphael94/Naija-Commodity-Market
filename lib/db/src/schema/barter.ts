import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const barterListingsTable = pgTable("barter_listings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  offerType: text("offer_type").notNull(),
  offerDescription: text("offer_description").notNull(),
  needType: text("need_type").notNull(),
  needDescription: text("need_description").notNull(),
  state: text("state").notNull(),
  lga: text("lga").notNull(),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const barterMatchesTable = pgTable("barter_matches", {
  id: serial("id").primaryKey(),
  listing1Id: integer("listing1_id").notNull(),
  listing2Id: integer("listing2_id").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertBarterListingSchema = createInsertSchema(barterListingsTable).omit({ id: true, createdAt: true, status: true });
export type InsertBarterListing = z.infer<typeof insertBarterListingSchema>;
export type BarterListing = typeof barterListingsTable.$inferSelect;

export const insertBarterMatchSchema = createInsertSchema(barterMatchesTable).omit({ id: true, createdAt: true, status: true });
export type InsertBarterMatch = z.infer<typeof insertBarterMatchSchema>;
export type BarterMatch = typeof barterMatchesTable.$inferSelect;
