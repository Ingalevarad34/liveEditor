import ApiResponse from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { registerUser, loginUser, updateUserProfile } from "../services/auth.service.js";

export const register = asyncHandler(async (req, res) => {
  const payload = await registerUser(req.body);
  res.status(201).json(new ApiResponse(payload, "Registered successfully"));
});

export const login = asyncHandler(async (req, res) => {
  const payload = await loginUser(req.body);
  res.status(200).json(new ApiResponse(payload, "Logged in successfully"));
});

export const me = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse({ user: req.user }, "Authenticated user"));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.user._id, req.body);
  res.status(200).json(new ApiResponse({ user }, "Profile updated"));
});
