import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, profilesTable, usersTable } from "@workspace/db";
import { GetLeaderboardResponse } from "@workspace/api-zod";
import { fullNameOf } from "../lib/profile";

const router: IRouter = Router();

router.get("/leaderboard", async (_req, res): Promise<void> => {
  const rows = await db
    .select({ profile: profilesTable, user: usersTable })
    .from(profilesTable)
    .leftJoin(usersTable, eq(profilesTable.userId, usersTable.id))
    .orderBy(desc(profilesTable.xp))
    .limit(50);

  const entries = rows.map(({ profile, user }, index) => ({
    userId: profile.userId,
    fullName: fullNameOf(user),
    profileImageUrl: user?.profileImageUrl ?? null,
    xp: profile.xp,
    streakDays: profile.streakDays,
    rank: index + 1,
  }));

  res.json(GetLeaderboardResponse.parse(entries));
});

export default router;
