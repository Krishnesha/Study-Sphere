import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, achievementsTable, userAchievementsTable } from "@workspace/db";
import { ListAchievementsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/achievements", async (req, res): Promise<void> => {
  const all = await db.select().from(achievementsTable).orderBy(achievementsTable.id);

  let earnedMap = new Map<number, Date>();
  if (req.isAuthenticated()) {
    const earned = await db
      .select()
      .from(userAchievementsTable)
      .where(eq(userAchievementsTable.userId, req.user.id));
    earnedMap = new Map(earned.map((e) => [e.achievementId, e.earnedAt]));
  }

  const result = all.map((a) => ({
    id: a.id,
    code: a.code,
    title: a.title,
    description: a.description,
    earned: earnedMap.has(a.id),
    earnedAt: earnedMap.get(a.id) ?? null,
  }));

  res.json(ListAchievementsResponse.parse(result));
});

export default router;
