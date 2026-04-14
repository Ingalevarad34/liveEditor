import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { run, submit } from "../controllers/execution.controller.js";

const router = Router();

router.use(requireAuth);
router.post("/run", run);
router.post("/submit", submit);

export default router;
