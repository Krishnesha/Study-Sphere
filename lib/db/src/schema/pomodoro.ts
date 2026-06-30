import { integer, pgEnum, pgTable, serial, timestamp, varchar } from "drizzle-orm/pg-core";
import { usersTable } from "./auth";

export const pomodoroTypeEnum = pgEnum("pomodoro_type", ["focus", "break"]);

export const pomodoroSessionsTable = pgTable("pomodoro_sessions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  durationMinutes: integer("duration_minutes").notNull(),
  sessionType: pomodoroTypeEnum("session_type").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
});

export type InsertPomodoroSession = typeof pomodoroSessionsTable.$inferInsert;
export type PomodoroSessionRow = typeof pomodoroSessionsTable.$inferSelect;
