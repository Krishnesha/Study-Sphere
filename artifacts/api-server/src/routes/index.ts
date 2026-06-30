import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import profileRouter from "./profile";
import groupsRouter from "./groups";
import tasksRouter from "./tasks";
import pomodoroRouter from "./pomodoro";
import analyticsRouter from "./analytics";
import leaderboardRouter from "./leaderboard";
import achievementsRouter from "./achievements";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(profileRouter);
router.use(groupsRouter);
router.use(tasksRouter);
router.use(pomodoroRouter);
router.use(analyticsRouter);
router.use(leaderboardRouter);
router.use(achievementsRouter);
router.use(adminRouter);

export default router;
