import ApiResponse from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  attachGithubToRoom,
  createRoom,
  deleteRoom,
  endRoom,
  getRoomByCode,
  joinRoom,
  kickMemberFromRoom,
  listRoomsForUser,
  syncRoomToGithub,
  updateActiveProblem,
  updateMemberRole,
  updateRoomTimer
} from "../services/room.service.js";

export const create = asyncHandler(async (req, res) => {
  const room = await createRoom({
    title: req.body.title,
    language: req.body.language,
    mode: req.body.mode,
    user: req.user,
    github: req.body.github || {}
  });
  res.status(201).json(new ApiResponse(room, "Room created"));
});

export const join = asyncHandler(async (req, res) => {
  const room = await joinRoom({ roomCode: req.params.roomCode, user: req.user });
  res.status(200).json(new ApiResponse(room, "Joined room"));
});

export const getOne = asyncHandler(async (req, res) => {
  const room = await getRoomByCode(req.params.roomCode);
  res.status(200).json(new ApiResponse(room, "Room fetched"));
});

export const mine = asyncHandler(async (req, res) => {
  const rooms = await listRoomsForUser(req.user._id);
  res.status(200).json(new ApiResponse(rooms, "Rooms fetched"));
});

export const setActiveProblem = asyncHandler(async (req, res) => {
  const room = await updateActiveProblem({
    roomCode: req.params.roomCode,
    index: Number(req.body.index),
    userId: req.user._id
  });
  res.status(200).json(new ApiResponse(room, "Active problem updated"));
});

export const closeRoom = asyncHandler(async (req, res) => {
  const room = await endRoom({
    roomCode: req.params.roomCode,
    userId: req.user._id
  });
  res.status(200).json(new ApiResponse(room, "Room ended"));
});

export const removeRoom = asyncHandler(async (req, res) => {
  await deleteRoom({
    roomCode: req.params.roomCode,
    userId: req.user._id
  });
  res.status(200).json(new ApiResponse(null, "Room deleted"));
});

export const attachGithub = asyncHandler(async (req, res) => {
  const room = await attachGithubToRoom({
    roomCode: req.params.roomCode,
    userId: req.user._id,
    repoUrl: req.body.repoUrl,
    branch: req.body.branch,
    defaultFilePath: req.body.defaultFilePath
  });
  res.status(200).json(new ApiResponse(room, "GitHub metadata attached"));
});

export const syncGithub = asyncHandler(async (req, res) => {
  const result = await syncRoomToGithub({
    roomCode: req.params.roomCode,
    userId: req.user._id,
    repoUrl: req.body.repoUrl,
    branch: req.body.branch,
    defaultFilePath: req.body.defaultFilePath,
    githubToken: req.body.githubToken
  });
  res.status(200).json(new ApiResponse(result, "GitHub sync completed"));
});

export const timerAction = asyncHandler(async (req, res) => {
  const room = await updateRoomTimer({
    roomCode: req.params.roomCode,
    userId: req.user._id,
    action: req.body.action,
    durationSec: req.body.durationSec
  });
  res.status(200).json(new ApiResponse(room, "Timer updated"));
});

export const changeMemberRole = asyncHandler(async (req, res) => {
  const room = await updateMemberRole({
    roomCode: req.params.roomCode,
    userId: req.user._id,
    targetUserId: req.body.targetUserId,
    role: req.body.role
  });
  res.status(200).json(new ApiResponse(room, "Member role updated"));
});

export const kickMember = asyncHandler(async (req, res) => {
  const room = await kickMemberFromRoom({
    roomCode: req.params.roomCode,
    userId: req.user._id,
    targetUserId: req.body.targetUserId
  });
  res.status(200).json(new ApiResponse(room, "Member removed from room"));
});
