import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { createMeta } from "../controllers/recording.controller.js";

const router = Router();

router.use(requireAuth);
router.post("/meta", createMeta);

export default router;
