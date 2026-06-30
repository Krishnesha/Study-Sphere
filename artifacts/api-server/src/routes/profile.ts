import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, profilesTable, usersTable } from "@workspace/db";
import { GetMyProfileResponse, UpdateMyProfileBody, UpdateMyProfileResponse } from "@workspace/api-zod";
import { ensureProfile, fullNameOf } from "../lib/profile";

const router: IRouter = Router();

router.get("/profile", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const profile = await ensureProfile(req.user.id);
  const user = req.user;

  res.json(
    GetMyProfileResponse.parse({
      userId: profile.userId,
      fullName: fullNameOf(user),
      profileImageUrl: user.profileImageUrl,
      college: profile.college,
      course: profile.course,
      academicYear: profile.academicYear,
      skills: profile.skills,
      studyGoals: profile.studyGoals,
      sessionsAttended: profile.sessionsAttended,
      xp: profile.xp,
      streakDays: profile.streakDays,
      isAdmin: profile.isAdmin,
      isBanned: profile.isBanned,
      createdAt: profile.createdAt,
    }),
  );
});

router.patch("/profile", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = UpdateMyProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await ensureProfile(req.user.id);

  const [updated] = await db
    .update(profilesTable)
    .set(parsed.data)
    .where(eq(profilesTable.userId, req.user.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }

  const user = req.user;
  res.json(
    UpdateMyProfileResponse.parse({
      userId: updated.userId,
      fullName: fullNameOf(user),
      profileImageUrl: user.profileImageUrl,
      college: updated.college,
      course: updated.course,
      academicYear: updated.academicYear,
      skills: updated.skills,
      studyGoals: updated.studyGoals,
      sessionsAttended: updated.sessionsAttended,
      xp: updated.xp,
      streakDays: updated.streakDays,
      isAdmin: updated.isAdmin,
      isBanned: updated.isBanned,
      createdAt: updated.createdAt,
    }),
  );
});

export default router;
