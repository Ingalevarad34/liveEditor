import { Router } from "express";
import {
  attachGithub,
  changeMemberRole,
  closeRoom,
  create,
  getOne,
  join,
  kickMember,
  mine,
  removeRoom,
  setActiveProblem,
  syncGithub,
  timerAction
} from "../controllers/room.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(requireAuth);
router.post("/", create);
router.get("/my", mine);
router.get("/:roomCode", getOne);
router.post("/:roomCode/join", join);
router.put("/:roomCode/active-problem", setActiveProblem);
router.put("/:roomCode/end", closeRoom);
router.delete("/:roomCode", removeRoom);
router.put("/:roomCode/github", attachGithub);
router.put("/:roomCode/github/sync", syncGithub);
router.put("/:roomCode/timer", timerAction);
router.put("/:roomCode/role", changeMemberRole);
router.put("/:roomCode/kick", kickMember);

export default router;
