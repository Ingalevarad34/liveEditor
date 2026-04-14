import mongoose from "mongoose";

const roomMemberSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    role: { type: String, enum: ["host", "member"], default: "member" }
  },
  { _id: false }
);

const roomTimerSchema = new mongoose.Schema(
  {
    durationSec: { type: Number, default: 0 },
    remainingSec: { type: Number, default: 0 },
    isRunning: { type: Boolean, default: false },
    startedAt: { type: Date, default: null }
  },
  { _id: false }
);

const githubConnectionSchema = new mongoose.Schema(
  {
    repoUrl: { type: String, default: "" },
    branch: { type: String, default: "main" },
    attachedAt: { type: Date, default: null },
    defaultFilePath: { type: String, default: "" },
    starterFiles: { type: [Object], default: [] },
    lastSyncedAt: { type: Date, default: null }
  },
  { _id: false }
);

const chatMessageSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    text: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const roomSchema = new mongoose.Schema(
  {
    roomCode: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    host: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    members: { type: [roomMemberSchema], default: [] },
    mode: { type: String, enum: ["free", "challenge"], default: "free" },
    language: { type: String, default: "javascript" },
    problems: [{ type: mongoose.Schema.Types.ObjectId, ref: "Problem" }],
    activeProblemIndex: { type: Number, default: 0 },
    codeSnapshot: { type: String, default: "" },
    challengeSnapshots: { type: Map, of: String, default: {} },
    githubConnection: { type: githubConnectionSchema, default: () => ({}) },
    timer: { type: roomTimerSchema, default: () => ({}) },
    chatMessages: { type: [chatMessageSchema], default: [] },
    isActive: { type: Boolean, default: true },
    endedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

export default mongoose.model("Room", roomSchema);
