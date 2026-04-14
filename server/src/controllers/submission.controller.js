import ApiResponse from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getHiddenAnalytics, getRoomLeaderboard, getSubmissionHistory } from "../services/submission.service.js";

export const history = asyncHandler(async (req, res) => {
  const data = await getSubmissionHistory(req.params.roomCode);
  res.status(200).json(new ApiResponse(data, "Submission history fetched"));
});

export const leaderboard = asyncHandler(async (req, res) => {
  const data = await getRoomLeaderboard(req.params.roomCode);
  res.status(200).json(new ApiResponse(data, "Leaderboard fetched"));
});

export const analytics = asyncHandler(async (req, res) => {
  const data = await getHiddenAnalytics(req.params.roomCode);
  res.status(200).json(new ApiResponse(data, "Hidden test case analytics fetched"));
});
