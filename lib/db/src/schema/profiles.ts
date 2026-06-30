import { boolean, integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { usersTable } from "./auth";

export const profilesTable = pgTable("profiles", {
  userId: varchar("user_id")
    .primaryKey()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  college: varchar("college"),
  course: varchar("course"),
  academicYear: varchar("academic_year"),
  skills: text("skills").array().notNull().default([]),
  studyGoals: text("study_goals"),
  sessionsAttended: integer("sessions_attended").notNull().default(0),
  xp: integer("xp").notNull().default(0),
  streakDays: integer("streak_days").notNull().default(0),
  isAdmin: boolean("is_admin").notNull().default(false),
  isBanned: boolean("is_banned").notNull().default(false),
  lastActiveDate: text("last_active_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type InsertProfile = typeof profilesTable.$inferInsert;
export type ProfileRow = typeof profilesTable.$inferSelect;
