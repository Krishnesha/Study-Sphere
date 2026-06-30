import { integer, pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { usersTable } from "./auth";

export const achievementsTable = pgTable("achievements", {
  id: serial("id").primaryKey(),
  code: varchar("code").notNull().unique(),
  title: varchar("title").notNull(),
  description: text("description").notNull(),
});

export const userAchievementsTable = pgTable("user_achievements", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  achievementId: integer("achievement_id")
    .notNull()
    .references(() => achievementsTable.id, { onDelete: "cascade" }),
  earnedAt: timestamp("earned_at", { withTimezone: true }).notNull().defaultNow(),
});

export type InsertAchievement = typeof achievementsTable.$inferInsert;
export type AchievementRow = typeof achievementsTable.$inferSelect;
export type InsertUserAchievement = typeof userAchievementsTable.$inferInsert;
export type UserAchievementRow = typeof userAchievementsTable.$inferSelect;
