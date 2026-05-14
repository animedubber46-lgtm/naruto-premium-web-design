import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const solveLinksTable = pgTable("solve_links", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  shortenerUrl: text("shortener_url").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertSolveLinkSchema = createInsertSchema(solveLinksTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSolveLink = z.infer<typeof insertSolveLinkSchema>;
export type SolveLink = typeof solveLinksTable.$inferSelect;
