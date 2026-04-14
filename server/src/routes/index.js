import { Router } from "express";
import authRoutes from "./auth.routes.js";
import roomRoutes from "./room.routes.js";
import executionRoutes from "./execution.routes.js";
import recordingRoutes from "./recording.routes.js";
import submissionRoutes from "./submission.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/rooms", roomRoutes);
router.use("/execution", executionRoutes);
router.use("/recordings", recordingRoutes);
router.use("/submissions", submissionRoutes);

export default router;
