import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { desc, eq, gte, sql } from "drizzle-orm";
import {
  db,
  messagesTable,
  profilesTable,
  studyGroupsTable,
  studySessionsTable,
  usersTable,
} from "@workspace/db";
import {
  GetAdminStatsResponse,
  ListAdminUsersResponse,
  UpdateAdminUserParams,
  UpdateAdminUserBody,
  UpdateAdminUserResponse,
  ListAdminGroupsResponse,
  DeleteAdminGroupParams,
} from "@workspace/api-zod";
import { ensureProfile, fullNameOf } from "../lib/profile";

const router: IRouter = Router();

async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const profile = await ensureProfile(req.user.id);
  if (!profile.isAdmin) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  next();
}

router.get("/admin/stats", requireAdmin, async (_req, res): Promise<void> => {
  const [[{ totalUsers }], [{ totalGroups }], [{ totalSessions }], [{ totalMessages }]] = await Promise.all([
    db.select({ totalUsers: sql<number>`count(*)::int` }).from(usersTable),
    db.select({ totalGroups: sql<number>`count(*)::int` }).from(studyGroupsTable),
    db.select({ totalSessions: sql<number>`count(*)::int` }).from(studySessionsTable),
    db.select({ totalMessages: sql<number>`count(*)::int` }).from(messagesTable),
  ]);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [{ count: activeFromMessages }] = await db
    .select({ count: sql<number>`count(distinct ${messagesTable.userId})::int` })
    .from(messagesTable)
    .where(gte(messagesTable.createdAt, todayStart));

  const [{ count: activeFromSessions }] = await db
    .select({ count: sql<number>`count(distinct ${studySessionsTable.userId})::int` })
    .from(studySessionsTable)
    .where(gte(studySessionsTable.startedAt, todayStart));

  res.json(
    GetAdminStatsResponse.parse({
      totalUsers,
      totalGroups,
      totalSessions,
      totalMessages,
      activeToday: Math.max(activeFromMessages, activeFromSessions),
    }),
  );
});

router.get("/admin/users", requireAdmin, async (_req, res): Promise<void> => {
  const rows = await db
    .select({ profile: profilesTable, user: usersTable })
    .from(profilesTable)
    .leftJoin(usersTable, eq(profilesTable.userId, usersTable.id))
    .orderBy(desc(profilesTable.createdAt));

  res.json(
    ListAdminUsersResponse.parse(
      rows.map(({ profile, user }) => ({
        userId: profile.userId,
        fullName: fullNameOf(user),
        email: user?.email ?? null,
        isAdmin: profile.isAdmin,
        isBanned: profile.isBanned,
        xp: profile.xp,
        createdAt: profile.createdAt,
      })),
    ),
  );
});

router.patch("/admin/users/:userId", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateAdminUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateAdminUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await ensureProfile(params.data.id);

  const [updated] = await db
    .update(profilesTable)
    .set(parsed.data)
    .where(eq(profilesTable.userId, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const user = await db.select().from(usersTable).where(eq(usersTable.id, params.data.id));

  res.json(
    UpdateAdminUserResponse.parse({
      userId: updated.userId,
      fullName: fullNameOf(user[0]),
      email: user[0]?.email ?? null,
      isAdmin: updated.isAdmin,
      isBanned: updated.isBanned,
      xp: updated.xp,
      createdAt: updated.createdAt,
    }),
  );
});

router.get("/admin/groups", requireAdmin, async (_req, res): Promise<void> => {
  const rows = await db.select().from(studyGroupsTable).orderBy(desc(studyGroupsTable.createdAt));
  res.json(ListAdminGroupsResponse.parse(rows));
});

router.delete("/admin/groups/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteAdminGroupParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(studyGroupsTable).where(eq(studyGroupsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
