import { boolean, date, pgEnum, pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { usersTable } from "./auth";

export const taskPriorityEnum = pgEnum("task_priority", ["low", "medium", "high"]);
export const taskTimeframeEnum = pgEnum("task_timeframe", ["daily", "weekly"]);

export const tasksTable = pgTable("tasks", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  title: varchar("title").notNull(),
  description: text("description"),
  dueDate: date("due_date", { mode: "string" }),
  priority: taskPriorityEnum("priority").notNull(),
  timeframe: taskTimeframeEnum("timeframe").notNull(),
  completed: boolean("completed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type InsertTask = typeof tasksTable.$inferInsert;
export type TaskRow = typeof tasksTable.$inferSelect;
