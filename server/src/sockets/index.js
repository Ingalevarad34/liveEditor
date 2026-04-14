import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import User from "../models/User.js";
import Room from "../models/Room.js";
import ApiError from "../utils/ApiError.js";
import {
  appendChatMessage,
  endRoom,
  getRoomByCode,
  kickMemberFromRoom,
  updateActiveProblem,
  updateMemberRole,
  updateRoomSnapshot,
  updateRoomTimer
} from "../services/room.service.js";

const roomPresence = new Map();

function ensureRoomPresence(roomCode) {
  if (!roomPresence.has(roomCode)) {
    roomPresence.set(roomCode, new Map());
  }
  return roomPresence.get(roomCode);
}

function getParticipants(roomCode) {
  return Array.from(roomPresence.get(roomCode)?.values() || []);
}

function emitParticipants(io, roomCode) {
  io.to(roomCode).emit("room:participants", { participants: getParticipants(roomCode) });
}

function buildParticipant(room, socket) {
  const member = room.members.find((item) => item.userId.toString() === socket.user?._id?.toString());
  return {
    socketId: socket.id,
    userId: socket.user._id.toString(),
    name: socket.user.name,
    role: member?.role || "member",
    micEnabled: false,
    speaking: false
  };
}

async function socketAuth(socket, next) {
  const token = socket.handshake.auth?.token;
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.userId).select("name email headline skills githubUrl linkedinUrl");
    socket.user = user || null;
    next();
  } catch {
    next();
  }
}

function emitSocketError(socket, error) {
  socket.emit("room:error", {
    message: error instanceof ApiError ? error.message : "Unexpected room error"
  });
}

export function registerSocketHandlers(io) {
  io.use(socketAuth);

  io.on("connection", (socket) => {
    socket.on("room:join", async ({ roomCode }) => {
      try {
        const room = await getRoomByCode(roomCode);
        socket.join(roomCode);

        if (socket.user) {
          const roomMap = ensureRoomPresence(roomCode);
          roomMap.set(socket.id, buildParticipant(room, socket));
          socket.data.activeRoom = roomCode;
        }

        emitParticipants(io, roomCode);
        socket.emit("room:state", {
          participants: getParticipants(roomCode),
          room
        });
      } catch (error) {
        emitSocketError(socket, error);
      }
    });

    socket.on("editor:change", async ({ roomCode, code, language, problemId }) => {
      try {
        await updateRoomSnapshot({ roomCode, codeSnapshot: code, language, problemId });
        socket.to(roomCode).emit("editor:update", { code, language, problemId });
      } catch (error) {
        emitSocketError(socket, error);
      }
    });

    socket.on("editor:languageChange", async ({ roomCode, language, code, problemId }) => {
      try {
        await updateRoomSnapshot({ roomCode, codeSnapshot: code, language, problemId });
        io.to(roomCode).emit("editor:languageUpdate", { language, code, problemId });
      } catch (error) {
        emitSocketError(socket, error);
      }
    });

    socket.on("editor:cursor", ({ roomCode, cursor }) => {
      const participant = roomPresence.get(roomCode)?.get(socket.id);
      socket.to(roomCode).emit("editor:cursorUpdate", {
        userId: participant?.userId || socket.id,
        name: participant?.name || socket.user?.name || "Participant",
        cursor
      });
    });

    socket.on("room:activeProblemChange", async ({ roomCode, index }) => {
      try {
        const room = await updateActiveProblem({
          roomCode,
          index,
          userId: socket.user?._id
        });
        io.to(roomCode).emit("room:activeProblemChanged", { room });
      } catch (error) {
        emitSocketError(socket, error);
      }
    });

    socket.on("chat:send", async ({ roomCode, text }) => {
      try {
        if (!socket.user) throw new ApiError(401, "Authentication required");
        const message = await appendChatMessage({ roomCode, user: socket.user, text });
        io.to(roomCode).emit("room:chatMessage", { message });
      } catch (error) {
        emitSocketError(socket, error);
      }
    });

    socket.on("voice:signal", ({ roomCode, targetSocketId, signal }) => {
      io.to(targetSocketId).emit("voice:signal", {
        roomCode,
        fromSocketId: socket.id,
        signal
      });
    });

    socket.on("voice:state", ({ roomCode, micEnabled, speaking }) => {
      const participant = roomPresence.get(roomCode)?.get(socket.id);
      if (!participant) return;

      participant.micEnabled = Boolean(micEnabled);
      participant.speaking = Boolean(speaking);
      emitParticipants(io, roomCode);
    });

    socket.on("room:timerAction", async ({ roomCode, action, durationSec }) => {
      try {
        const room = await updateRoomTimer({
          roomCode,
          userId: socket.user?._id,
          action,
          durationSec
        });
        io.to(roomCode).emit("room:timerUpdated", { timer: room.timer, room });
      } catch (error) {
        emitSocketError(socket, error);
      }
    });

    socket.on("room:end", async ({ roomCode }) => {
      try {
        const room = await endRoom({ roomCode, userId: socket.user?._id });
        io.to(roomCode).emit("room:forceStopRecording", {
          reason: "The host ended the room."
        });
        io.to(roomCode).emit("room:ended", {
          room,
          reason: "The host ended the room."
        });
      } catch (error) {
        emitSocketError(socket, error);
      }
    });

    socket.on("room:roleUpdate", async ({ roomCode, targetUserId, role }) => {
      try {
        const room = await updateMemberRole({
          roomCode,
          userId: socket.user?._id,
          targetUserId,
          role
        });

        const roomMap = roomPresence.get(roomCode);
        if (roomMap) {
          for (const participant of roomMap.values()) {
            participant.role =
              room.members.find((member) => member.userId.toString() === participant.userId)?.role || "member";
          }
        }

        emitParticipants(io, roomCode);
        io.to(roomCode).emit("room:roleUpdated", { room });
      } catch (error) {
        emitSocketError(socket, error);
      }
    });

    socket.on("room:kickMember", async ({ roomCode, targetUserId }) => {
      try {
        const room = await kickMemberFromRoom({
          roomCode,
          userId: socket.user?._id,
          targetUserId
        });

        const roomMap = roomPresence.get(roomCode);
        if (roomMap) {
          for (const [socketId, participant] of roomMap.entries()) {
            if (participant.userId === targetUserId) {
              io.to(socketId).emit("room:kicked", {
                roomCode,
                reason: "The host removed you from the room."
              });
              io.sockets.sockets.get(socketId)?.leave(roomCode);
              roomMap.delete(socketId);
            }
          }
        }

        emitParticipants(io, roomCode);
        io.to(roomCode).emit("room:roleUpdated", { room });
      } catch (error) {
        emitSocketError(socket, error);
      }
    });

    socket.on("room:leave", ({ roomCode }) => {
      socket.leave(roomCode);
      const roomMap = roomPresence.get(roomCode);
      if (roomMap) {
        roomMap.delete(socket.id);
        emitParticipants(io, roomCode);
      }
    });

    socket.on("disconnect", () => {
      for (const [roomCode, users] of roomPresence.entries()) {
        if (users.delete(socket.id)) {
          emitParticipants(io, roomCode);
        }
      }
    });
  });
}
