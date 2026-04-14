import { io } from "socket.io-client";
import { useAuthStore } from "../store/authStore";

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(import.meta.env.VITE_SOCKET_URL || "https://liveeditor-l9ns.onrender.com", {
      autoConnect: false,
      auth: {
        token: useAuthStore.getState().token
      }
    });
  }
  socket.auth = { token: useAuthStore.getState().token };
  return socket;
}
