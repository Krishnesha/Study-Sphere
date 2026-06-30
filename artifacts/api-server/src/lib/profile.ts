import { eq } from "drizzle-orm";
import { db, profilesTable, usersTable, type ProfileRow } from "@workspace/db";

export function fullNameOf(user: { firstName: string | null; lastName: string | null } | undefined | null): string | null {
  if (!user) return null;
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name.length > 0 ? name : null;
}

export async function ensureProfile(userId: string): Promise<ProfileRow> {
  const [existing] = await db.select().from(profilesTable).where(eq(profilesTable.userId, userId));
  if (existing) return existing;

  const [created] = await db.insert(profilesTable).values({ userId }).returning();
  if (!created) {
    throw new Error("Failed to create profile");
  }
  return created;
}

const XP_REWARDS = {
  focusSession: 10,
  taskCompleted: 5,
  studySessionEnded: 15,
} as const;

function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export async function awardXp(userId: string, amount: keyof typeof XP_REWARDS | number): Promise<void> {
  const profile = await ensureProfile(userId);
  const xpGain = typeof amount === "number" ? amount : XP_REWARDS[amount];

  const today = todayString();
  let streakDays = profile.streakDays;
  if (profile.lastActiveDate !== today) {
    streakDays = profile.lastActiveDate === yesterdayString() ? profile.streakDays + 1 : 1;
  }

  await db
    .update(profilesTable)
    .set({
      xp: profile.xp + xpGain,
      streakDays,
      lastActiveDate: today,
    })
    .where(eq(profilesTable.userId, userId));
}

export async function getUserById(userId: string) {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  return user ?? null;
}
