import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { analytics, history, leaderboard } from "../controllers/submission.controller.js";

const router = Router();

router.use(requireAuth);
router.get("/rooms/:roomCode/history", history);
router.get("/rooms/:roomCode/leaderboard", leaderboard);
router.get("/rooms/:roomCode/analytics", analytics);

export default router;
