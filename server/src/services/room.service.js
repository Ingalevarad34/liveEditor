import axios from "axios";
import Room from "../models/Room.js";
import { env } from "../config/env.js";
import ApiError from "../utils/ApiError.js";
import { generateRoomCode } from "../utils/generateRoomCode.js";
import { ensureStarterProblems } from "./problem.service.js";

const languageStarterTemplates = {
  javascript: {
    path: "src/index.js",
    content: `function solve(input) {\n  return input.trim();\n}\n\nconst fs = require("fs");\nconst input = fs.readFileSync(0, "utf8");\nconsole.log(solve(input));\n`
  },
  python: {
    path: "src/main.py",
    content: `def solve(text):\n    return text.strip()\n\nif __name__ == "__main__":\n    import sys\n    data = sys.stdin.read()\n    print(solve(data))\n`
  },
  java: {
    path: "src/Main.java",
    content: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in).useDelimiter("\\\\A");\n        String input = sc.hasNext() ? sc.next() : "";\n        System.out.println(input.trim());\n    }\n}\n`
  },
  cpp: {
    path: "src/main.cpp",
    content: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n  ios::sync_with_stdio(false);\n  cin.tie(nullptr);\n  string input((istreambuf_iterator<char>(cin)), istreambuf_iterator<char>());\n  while (!input.empty() && (input.back() == '\\n' || input.back() == '\\r' || input.back() == ' ')) input.pop_back();\n  cout << input;\n  return 0;\n}\n`
  },
  c: {
    path: "src/main.c",
    content: `#include <stdio.h>\n\nint main() {\n  char input[4096];\n  int len = fread(input, 1, sizeof(input) - 1, stdin);\n  input[len] = '\\0';\n  while (len > 0 && (input[len - 1] == '\\n' || input[len - 1] == '\\r' || input[len - 1] == ' ')) {\n    input[--len] = '\\0';\n  }\n  printf("%s", input);\n  return 0;\n}\n`
  }
};

export function getSnapshotKey({ problemId, language }) {
  return `${problemId}:${language}`;
}

export function getDefaultCode(language = "javascript") {
  return languageStarterTemplates[language]?.content || languageStarterTemplates.javascript.content;
}

export function getStarterFilesForLanguage(language = "javascript") {
  const starter = languageStarterTemplates[language] || languageStarterTemplates.javascript;

  return [
    {
      path: starter.path,
      content: starter.content
    },
    {
      path: "README.md",
      content: `# NeonCode Live Room Export\n\nThis starter file map was generated for a free mode room.\n\nLanguage: ${language}\n\nUse these files to mirror the room code into a connected GitHub repository manually or via a future OAuth flow.\n`
    }
  ];
}

function sanitizeRepoUrl(value = "") {
  const input = String(value || "").trim();
  if (!input) return "";

  const httpsMatch = input.match(/https?:\/\/github\.com\/[\w.-]+\/[\w.-]+(?:\.git)?/i);
  if (httpsMatch) return httpsMatch[0].replace(/\.git$/i, "");

  const sshMatch = input.match(/git@github\.com:([\w.-]+)\/([\w.-]+)(?:\.git)?/i);
  if (sshMatch) return `https://github.com/${sshMatch[1]}/${sshMatch[2].replace(/\.git$/i, "")}`;

  const shorthandMatch = input.match(/^([\w.-]+)\/([\w.-]+)$/);
  if (shorthandMatch) return `https://github.com/${shorthandMatch[1]}/${shorthandMatch[2]}`;

  return input.replace(/\.git$/i, "");
}

function parseGithubRepo(value = "") {
  const repoUrl = sanitizeRepoUrl(value);
  const match = repoUrl.match(/^https?:\/\/github\.com\/([\w.-]+)\/([\w.-]+)$/i);
  if (!match) {
    throw new ApiError(400, "Enter a valid GitHub repository URL like https://github.com/owner/repo");
  }

  return {
    owner: match[1],
    repo: match[2],
    repoUrl
  };
}

function normalizeFilePath(value = "", language = "javascript") {
  const fallbackPath = getStarterFilesForLanguage(language)[0]?.path || "src/index.js";
  const nextPath = String(value || "").trim().replace(/^\/+/, "");
  return nextPath || fallbackPath;
}

function buildGithubExportFiles(room, defaultFilePath) {
  const mainFilePath = normalizeFilePath(defaultFilePath, room.language);

  return [
    {
      path: mainFilePath,
      content: room.codeSnapshot || getDefaultCode(room.language)
    },
    {
      path: "README.md",
      content:
        `# ${room.title}\n\n` +
        `Synced from NeonCode Live.\n\n` +
        `- Room code: ${room.roomCode}\n` +
        `- Language: ${room.language}\n` +
        `- Mode: ${room.mode}\n`
    }
  ];
}

function encodeGithubPath(filePath) {
  return filePath.split("/").map((segment) => encodeURIComponent(segment)).join("/");
}

async function fetchGithubFileSha({ owner, repo, path, branch, headers }) {
  try {
    const { data } = await axios.get(
      `https://api.github.com/repos/${owner}/${repo}/contents/${encodeGithubPath(path)}`,
      {
        headers,
        params: { ref: branch }
      }
    );
    return data.sha || null;
  } catch (error) {
    if (error.response?.status === 404) return null;
    throw error;
  }
}

function resolveTimerState(timer = {}) {
  if (!timer.isRunning || !timer.startedAt) {
    return {
      durationSec: timer.durationSec || 0,
      remainingSec: timer.remainingSec || timer.durationSec || 0,
      isRunning: Boolean(timer.isRunning),
      startedAt: timer.startedAt || null
    };
  }

  const elapsed = Math.floor((Date.now() - new Date(timer.startedAt).getTime()) / 1000);
  const remainingSec = Math.max(0, (timer.remainingSec || timer.durationSec || 0) - elapsed);

  return {
    durationSec: timer.durationSec || 0,
    remainingSec,
    isRunning: remainingSec > 0,
    startedAt: remainingSec > 0 ? timer.startedAt : null
  };
}

async function ensureUniqueRoomCode() {
  let roomCode = generateRoomCode();
  while (await Room.exists({ roomCode })) {
    roomCode = generateRoomCode();
  }
  return roomCode;
}

export async function createRoom({ title, language, mode, user, github = {} }) {
  const starterProblems = await ensureStarterProblems();
  const roomMode = mode === "challenge" ? "challenge" : "free";
  const selectedLanguage = language || "javascript";
  const roomCode = await ensureUniqueRoomCode();
  const initialProblem = starterProblems[0];
  const defaultFilePath = roomMode === "free" ? normalizeFilePath(github.defaultFilePath, selectedLanguage) : "";
  const starterFiles =
    roomMode === "free"
      ? buildGithubExportFiles(
          {
            roomCode,
            title: title || "Free Coding Room",
            language: selectedLanguage,
            mode: roomMode,
            codeSnapshot: getDefaultCode(selectedLanguage)
          },
          defaultFilePath
        )
      : [];

  const room = await Room.create({
    roomCode,
    title: title || (roomMode === "challenge" ? "Challenge Arena" : "Free Coding Room"),
    host: user._id,
    members: [{ userId: user._id, name: user.name, role: "host" }],
    mode: roomMode,
    language: selectedLanguage,
    problems: roomMode === "challenge" ? starterProblems.map((problem) => problem._id) : [],
    activeProblemIndex: 0,
    codeSnapshot:
      roomMode === "challenge"
        ? initialProblem?.starterCode?.[selectedLanguage] || getDefaultCode(selectedLanguage)
        : getDefaultCode(selectedLanguage),
    challengeSnapshots:
      roomMode === "challenge" && initialProblem
        ? { [getSnapshotKey({ problemId: initialProblem._id.toString(), language: selectedLanguage })]: initialProblem?.starterCode?.[selectedLanguage] || getDefaultCode(selectedLanguage) }
        : {},
    githubConnection:
      roomMode === "free"
        ? {
            repoUrl: sanitizeRepoUrl(github.repoUrl),
            branch: github.branch?.trim() || "main",
            attachedAt: github.repoUrl ? new Date() : null,
            defaultFilePath,
            starterFiles
          }
        : undefined,
    timer: {
      durationSec: 0,
      remainingSec: 0,
      isRunning: false,
      startedAt: null
    }
  });

  return getRoomByCode(room.roomCode);
}

export async function joinRoom({ roomCode, user }) {
  const room = await Room.findOne({ roomCode });
  if (!room) throw new ApiError(404, "Room not found");
  if (!room.isActive) throw new ApiError(400, "This room has been closed by the host");

  const alreadyMember = room.members.some((member) => member.userId.toString() === user._id.toString());
  if (!alreadyMember) {
    room.members.push({ userId: user._id, name: user.name, role: "member" });
    await room.save();
  }

  return getRoomByCode(roomCode);
}

export async function getRoomByCode(roomCode) {
  const room = await Room.findOne({ roomCode })
    .populate("host", "name email headline skills githubUrl linkedinUrl")
    .populate("problems");
  if (!room) throw new ApiError(404, "Room not found");

  const timer = resolveTimerState(room.timer);
  room.timer = timer;
  if (room.timer.isRunning !== timer.isRunning || room.timer.remainingSec !== timer.remainingSec) {
    await room.save();
  }

  return room;
}

export async function listRoomsForUser(userId) {
  const rooms = await Room.find({ "members.userId": userId }).populate("problems", "title difficulty").sort({ updatedAt: -1 });
  return rooms.map((room) => {
    room.timer = resolveTimerState(room.timer);
    return room;
  });
}

export async function updateRoomSnapshot({ roomCode, codeSnapshot, language, problemId }) {
  const room = await Room.findOne({ roomCode }).populate("problems");
  if (!room) throw new ApiError(404, "Room not found");
  if (!room.isActive) throw new ApiError(400, "Room is closed");

  room.language = language || room.language;

  if (room.mode === "challenge" && problemId) {
    const key = getSnapshotKey({ problemId, language: room.language });
    room.challengeSnapshots.set(key, codeSnapshot);
    room.codeSnapshot = codeSnapshot;
  } else {
    room.codeSnapshot = codeSnapshot;
  }

  await room.save();
  return room;
}

export async function updateActiveProblem({ roomCode, index, userId }) {
  const room = await Room.findOne({ roomCode }).populate("problems");
  if (!room) throw new ApiError(404, "Room not found");
  if (!room.isActive) throw new ApiError(400, "Room is closed");
  if (room.mode !== "challenge") throw new ApiError(400, "Active problem only exists in challenge mode");
  if (index < 0 || index >= room.problems.length) throw new ApiError(400, "Invalid problem index");
  if (userId && room.host.toString() !== userId.toString()) throw new ApiError(403, "Only the host can change questions");

  room.activeProblemIndex = index;
  const problem = room.problems[index];
  const key = getSnapshotKey({ problemId: problem._id.toString(), language: room.language });
  room.codeSnapshot = room.challengeSnapshots.get(key) || problem.starterCode?.[room.language] || getDefaultCode(room.language);
  await room.save();
  return getRoomByCode(roomCode);
}

export async function endRoom({ roomCode, userId }) {
  const room = await Room.findOne({ roomCode });
  if (!room) throw new ApiError(404, "Room not found");
  if (room.host.toString() !== userId.toString()) throw new ApiError(403, "Only the host can end this room");
  if (!room.isActive) return getRoomByCode(roomCode);

  room.isActive = false;
  room.endedAt = new Date();
  room.timer.isRunning = false;
  room.timer.startedAt = null;
  await room.save();

  return getRoomByCode(roomCode);
}

export async function deleteRoom({ roomCode, userId }) {
  const room = await Room.findOne({ roomCode });
  if (!room) throw new ApiError(404, "Room not found");
  if (room.host.toString() !== userId.toString()) throw new ApiError(403, "Only the host can delete this room");
  if (room.isActive) throw new ApiError(400, "End the room before deleting it");

  await Room.deleteOne({ _id: room._id });
}

export async function attachGithubToRoom({ roomCode, userId, repoUrl, branch, defaultFilePath }) {
  const room = await Room.findOne({ roomCode });
  if (!room) throw new ApiError(404, "Room not found");
  if (room.host.toString() !== userId.toString()) throw new ApiError(403, "Only the host can attach GitHub metadata");
  if (room.mode !== "free") throw new ApiError(400, "GitHub attachment is only available in free mode rooms");

  const nextDefaultFilePath = normalizeFilePath(defaultFilePath || room.githubConnection?.defaultFilePath, room.language);
  const starterFiles = buildGithubExportFiles(room, nextDefaultFilePath);
  room.githubConnection = {
    ...room.githubConnection,
    repoUrl: sanitizeRepoUrl(repoUrl),
    branch: branch?.trim() || "main",
    attachedAt: repoUrl ? new Date() : null,
    defaultFilePath: nextDefaultFilePath,
    starterFiles
  };

  await room.save();
  return getRoomByCode(roomCode);
}

export async function syncRoomToGithub({ roomCode, userId, repoUrl, branch, defaultFilePath, githubToken }) {
  const room = await Room.findOne({ roomCode });
  if (!room) throw new ApiError(404, "Room not found");
  if (room.host.toString() !== userId.toString()) throw new ApiError(403, "Only the host can sync this room to GitHub");
  if (room.mode !== "free") throw new ApiError(400, "GitHub sync is only available in free mode rooms");

  const repoInfo = parseGithubRepo(repoUrl || room.githubConnection?.repoUrl || "");
  const nextBranch = String(branch || room.githubConnection?.branch || "main").trim() || "main";
  const nextDefaultFilePath = normalizeFilePath(defaultFilePath || room.githubConnection?.defaultFilePath, room.language);
  const token = String(githubToken || env.githubToken || "").trim();

  if (!token) {
    throw new ApiError(400, "Add a GitHub personal access token with contents write access to sync files");
  }

  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "User-Agent": "NeonCode-Live"
  };

  const files = buildGithubExportFiles(room, nextDefaultFilePath);

  try {
    for (const file of files) {
      const sha = await fetchGithubFileSha({
        owner: repoInfo.owner,
        repo: repoInfo.repo,
        path: file.path,
        branch: nextBranch,
        headers
      });

      await axios.put(
        `https://api.github.com/repos/${repoInfo.owner}/${repoInfo.repo}/contents/${encodeGithubPath(file.path)}`,
        {
          message: `Sync room ${room.roomCode} from NeonCode Live`,
          content: Buffer.from(file.content, "utf8").toString("base64"),
          branch: nextBranch,
          ...(sha ? { sha } : {})
        },
        { headers }
      );
    }
  } catch (error) {
    throw new ApiError(400, error.response?.data?.message || "GitHub sync failed");
  }

  room.githubConnection = {
    ...room.githubConnection,
    repoUrl: repoInfo.repoUrl,
    branch: nextBranch,
    attachedAt: room.githubConnection?.attachedAt || new Date(),
    defaultFilePath: nextDefaultFilePath,
    starterFiles: files,
    lastSyncedAt: new Date()
  };

  await room.save();

  return {
    room: await getRoomByCode(roomCode),
    pushedFiles: files.map((file) => file.path)
  };
}

export async function appendChatMessage({ roomCode, user, text }) {
  const room = await Room.findOne({ roomCode });
  if (!room) throw new ApiError(404, "Room not found");
  if (!room.isActive) throw new ApiError(400, "Room is closed");

  const cleaned = String(text || "").trim();
  if (!cleaned) throw new ApiError(400, "Message cannot be empty");

  room.chatMessages.push({
    userId: user._id,
    name: user.name,
    text: cleaned,
    createdAt: new Date()
  });

  if (room.chatMessages.length > 200) {
    room.chatMessages = room.chatMessages.slice(-200);
  }

  await room.save();
  return room.chatMessages[room.chatMessages.length - 1];
}

export async function updateRoomTimer({ roomCode, userId, action, durationSec }) {
  const room = await Room.findOne({ roomCode });
  if (!room) throw new ApiError(404, "Room not found");
  if (room.host.toString() !== userId.toString()) throw new ApiError(403, "Only the host can control the timer");

  const timer = resolveTimerState(room.timer);

  if (action === "start") {
    const nextDuration = Number(durationSec ?? timer.remainingSec ?? timer.durationSec ?? 0);
    room.timer = {
      durationSec: nextDuration,
      remainingSec: nextDuration,
      isRunning: true,
      startedAt: new Date()
    };
  } else if (action === "pause") {
    room.timer = {
      durationSec: timer.durationSec,
      remainingSec: timer.remainingSec,
      isRunning: false,
      startedAt: null
    };
  } else if (action === "resume") {
    room.timer = {
      durationSec: timer.durationSec,
      remainingSec: timer.remainingSec,
      isRunning: timer.remainingSec > 0,
      startedAt: timer.remainingSec > 0 ? new Date() : null
    };
  } else if (action === "reset") {
    const base = Number(durationSec ?? timer.durationSec ?? 0);
    room.timer = {
      durationSec: base,
      remainingSec: base,
      isRunning: false,
      startedAt: null
    };
  } else {
    throw new ApiError(400, "Unsupported timer action");
  }

  await room.save();
  return getRoomByCode(roomCode);
}

export async function updateMemberRole({ roomCode, userId, targetUserId, role }) {
  const room = await Room.findOne({ roomCode });
  if (!room) throw new ApiError(404, "Room not found");
  if (room.host.toString() !== userId.toString()) throw new ApiError(403, "Only the host can update roles");
  if (!["host", "member"].includes(role)) throw new ApiError(400, "Invalid role");

  const targetMember = room.members.find((member) => member.userId.toString() === targetUserId.toString());
  if (!targetMember) throw new ApiError(404, "Target member not found in room");

  if (role === "host") {
    room.host = targetMember.userId;
    room.members = room.members.map((member) => ({
      ...member.toObject?.() ?? member,
      role: member.userId.toString() === targetUserId.toString() ? "host" : "member"
    }));
  } else {
    if (targetMember.userId.toString() === room.host.toString()) {
      throw new ApiError(400, "The current host must transfer host role before becoming a member");
    }
    targetMember.role = "member";
  }

  await room.save();
  return getRoomByCode(roomCode);
}

export async function kickMemberFromRoom({ roomCode, userId, targetUserId }) {
  const room = await Room.findOne({ roomCode });
  if (!room) throw new ApiError(404, "Room not found");
  if (room.host.toString() !== userId.toString()) throw new ApiError(403, "Only the host can remove members");
  if (room.host.toString() === targetUserId.toString()) throw new ApiError(400, "Host cannot remove themselves");

  room.members = room.members.filter((member) => member.userId.toString() !== targetUserId.toString());
  await room.save();
  return getRoomByCode(roomCode);
}
