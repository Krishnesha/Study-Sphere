import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, pomodoroSessionsTable } from "@workspace/db";
import { ListPomodoroSessionsResponse, CreatePomodoroSessionBody, CreatePomodoroSessionResponse } from "@workspace/api-zod";
import { awardXp } from "../lib/profile";

const router: IRouter = Router();

router.get("/pomodoro-sessions", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const rows = await db
    .select()
    .from(pomodoroSessionsTable)
    .where(eq(pomodoroSessionsTable.userId, req.user.id))
    .orderBy(desc(pomodoroSessionsTable.completedAt))
    .limit(100);

  res.json(ListPomodoroSessionsResponse.parse(rows));
});

router.post("/pomodoro-sessions", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const parsed = CreatePomodoroSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [session] = await db
    .insert(pomodoroSessionsTable)
    .values({ ...parsed.data, userId: req.user.id })
    .returning();

  if (!session) {
    res.status(500).json({ error: "Failed to log session" });
    return;
  }

  if (parsed.data.sessionType === "focus") {
    await awardXp(req.user.id, "focusSession");
  }

  res.status(201).json(CreatePomodoroSessionResponse.parse(session));
});

export default router;
