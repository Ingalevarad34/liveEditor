import ApiResponse from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { runCode, submitCode } from "../services/execution.service.js";

export const run = asyncHandler(async (req, res) => {
  const result = await runCode(req.body);
  res.status(200).json(new ApiResponse(result, "Code executed"));
});

export const submit = asyncHandler(async (req, res) => {
  const result = await submitCode({
    roomCode: req.body.roomCode,
    language: req.body.language,
    sourceCode: req.body.sourceCode,
    userId: req.user._id
  });

  res.status(200).json(new ApiResponse(result, "Submission evaluated"));
});
