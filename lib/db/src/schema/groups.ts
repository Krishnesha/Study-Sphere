import { integer, pgEnum, pgTable, serial, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { usersTable } from "./auth";

export const difficultyEnum = pgEnum("difficulty", ["beginner", "intermediate", "advanced"]);
export const privacyEnum = pgEnum("privacy", ["public", "private", "invite_only"]);
export const memberRoleEnum = pgEnum("member_role", ["owner", "member"]);

export const studyGroupsTable = pgTable("study_groups", {
  id: serial("id").primaryKey(),
  name: varchar("name").notNull(),
  description: text("description").notNull().default(""),
  subject: varchar("subject").notNull(),
  difficulty: difficultyEnum("difficulty").notNull(),
  maxParticipants: integer("max_participants").notNull(),
  schedule: varchar("schedule").notNull().default(""),
  privacy: privacyEnum("privacy").notNull(),
  bannerColor: varchar("banner_color").notNull().default("#6366f1"),
  ownerId: varchar("owner_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const groupMembersTable = pgTable("group_members", {
  id: serial("id").primaryKey(),
  groupId: integer("group_id")
    .notNull()
    .references(() => studyGroupsTable.id, { onDelete: "cascade" }),
  userId: varchar("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  role: memberRoleEnum("role").notNull().default("member"),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
});

export type InsertStudyGroup = typeof studyGroupsTable.$inferInsert;
export type StudyGroupRow = typeof studyGroupsTable.$inferSelect;
export type InsertGroupMember = typeof groupMembersTable.$inferInsert;
export type GroupMemberRow = typeof groupMembersTable.$inferSelect;
