import Recording from "../models/Recording.js";
import { getRoomByCode } from "./room.service.js";

export async function saveRecordingMeta({ roomCode, userId, fileName, mimeType }) {
  const room = await getRoomByCode(roomCode);

  return Recording.create({
    room: room._id,
    user: userId,
    fileName,
    mimeType
  });
}
