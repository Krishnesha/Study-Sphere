import { Router, type IRouter } from "express";
import { and, eq, gte, sql } from "drizzle-orm";
import { db, groupMembersTable, pomodoroSessionsTable, studyGroupsTable, tasksTable } from "@workspace/db";
import { GetAnalyticsSummaryResponse } from "@workspace/api-zod";
import { ensureProfile } from "../lib/profile";

const router: IRouter = Router();

function dayLabel(d: Date): string {
  return d.toLocaleDateString("en-US", { weekday: "short" });
}

function monthLabel(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short" });
}

router.get("/analytics/summary", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const userId = req.user.id;
  const profile = await ensureProfile(userId);

  const focusSessions = await db
    .select()
    .from(pomodoroSessionsTable)
    .where(and(eq(pomodoroSessionsTable.userId, userId), eq(pomodoroSessionsTable.sessionType, "focus")));

  const totalMinutes = focusSessions.reduce((sum, s) => sum + s.durationMinutes, 0);

  const myGroups = await db
    .select({ groupId: groupMembersTable.groupId })
    .from(groupMembersTable)
    .where(eq(groupMembersTable.userId, userId));

  const subjectsCovered = new Set<string>();
  if (myGroups.length > 0) {
    const groups = await db.select().from(studyGroupsTable);
    const myGroupIds = new Set(myGroups.map((g) => g.groupId));
    for (const g of groups) {
      if (myGroupIds.has(g.id)) subjectsCovered.add(g.subject);
    }
  }

  const completedTasks = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(tasksTable)
    .where(and(eq(tasksTable.userId, userId), eq(tasksTable.completed, true)));

  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const recentFocus = focusSessions.filter((s) => s.completedAt >= sevenDaysAgo);
  const weeklyMinutes = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sevenDaysAgo);
    d.setDate(sevenDaysAgo.getDate() + i);
    const next = new Date(d);
    next.setDate(d.getDate() + 1);
    const minutes = recentFocus
      .filter((s) => s.completedAt >= d && s.completedAt < next)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    return { label: dayLabel(d), minutes };
  });

  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const recentMonthly = focusSessions.filter((s) => s.completedAt >= sixMonthsAgo);
  const monthlyMinutes = Array.from({ length: 6 }, (_, i) => {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() - 5 + i + 1, 1);
    const minutes = recentMonthly
      .filter((s) => s.completedAt >= monthStart && s.completedAt < monthEnd)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    return { label: monthLabel(monthStart), minutes };
  });

  res.json(
    GetAnalyticsSummaryResponse.parse({
      totalHoursStudied: Math.round((totalMinutes / 60) * 10) / 10,
      sessionsAttended: profile.sessionsAttended,
      subjectsCovered: Array.from(subjectsCovered),
      goalsCompleted: completedTasks[0]?.count ?? 0,
      weeklyMinutes,
      monthlyMinutes,
      streakDays: profile.streakDays,
      xp: profile.xp,
    }),
  );
});

export default router;
