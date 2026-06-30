import { integer, pgEnum, pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { usersTable } from "./auth";
import { studyGroupsTable } from "./groups";

export const resourceTypeEnum = pgEnum("resource_type", ["link", "note", "file"]);

export const resourcesTable = pgTable("resources", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id")
    .notNull()
    .references(() => studyGroupsTable.id, { onDelete: "cascade" }),
  userId: varchar("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  title: varchar("title").notNull(),
  type: resourceTypeEnum("type").notNull(),
  url: text("url"),
  content: text("content"),
  subject: varchar("subject"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type InsertResource = typeof resourcesTable.$inferInsert;
export type ResourceRow = typeof resourcesTable.$inferSelect;
