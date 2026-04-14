import ApiResponse from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { saveRecordingMeta } from "../services/recording.service.js";

export const createMeta = asyncHandler(async (req, res) => {
  const result = await saveRecordingMeta({
    roomCode: req.body.roomCode,
    fileName: req.body.fileName,
    mimeType: req.body.mimeType,
    userId: req.user._id
  });

  res.status(201).json(new ApiResponse(result, "Recording metadata saved"));
});
