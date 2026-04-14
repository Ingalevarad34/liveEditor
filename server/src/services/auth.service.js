import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import { env } from "../config/env.js";

function signToken(userId) {
  return jwt.sign({ userId }, env.jwtSecret, { expiresIn: "7d" });
}

function normalizeSkills(skills) {
  if (Array.isArray(skills)) {
    return [...new Set(skills.map((item) => String(item).trim()).filter(Boolean))];
  }

  if (typeof skills === "string") {
    return [...new Set(skills.split(",").map((item) => item.trim()).filter(Boolean))];
  }

  return [];
}

function toSafeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    headline: user.headline || "",
    bio: user.bio || "",
    skills: user.skills || [],
    college: user.college || "",
    githubUrl: user.githubUrl || "",
    linkedinUrl: user.linkedinUrl || ""
  };
}

export async function registerUser({ name, email, password }) {
  const existingUser = await User.findOne({ email });
  if (existingUser) throw new ApiError(409, "Email already exists");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash });
  const token = signToken(user._id.toString());

  return {
    user: toSafeUser(user),
    token
  };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email });
  if (!user) throw new ApiError(401, "Invalid email or password");

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) throw new ApiError(401, "Invalid email or password");

  const token = signToken(user._id.toString());

  return {
    user: toSafeUser(user),
    token
  };
}

export async function updateUserProfile(userId, payload) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "User not found");

  user.name = payload.name?.trim() || user.name;
  user.headline = payload.headline?.trim() || "";
  user.bio = payload.bio?.trim() || "";
  user.college = payload.college?.trim() || "";
  user.githubUrl = payload.githubUrl?.trim() || "";
  user.linkedinUrl = payload.linkedinUrl?.trim() || "";
  user.skills = normalizeSkills(payload.skills);

  await user.save();
  return toSafeUser(user);
}
