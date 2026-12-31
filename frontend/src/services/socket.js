
import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";
let socket = null;
let activeToken = null;

export const connectSocket = (token) => {
  if (!token) {
    console.error("Socket connection failed: JWT token missing");
    return null;
  }

  // Reuse the existing connection when the same user is authenticated.
  if (socket && activeToken === token) {
    if (!socket.connected && !socket.active) {
      socket.connect();
    }

    return socket;
  }

  // Disconnect an old connection only when authentication changes.
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }

  activeToken = token;

  socket = io(SOCKET_URL, {
    auth: { token },
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
  });

  socket.on("connect", () => {
    console.log("Socket connected:", socket.id);
  });

  socket.on("connect_error", (error) => {
    console.error("Socket connection error:", error.message);
  });

  socket.on("disconnect", (reason) => {
    console.log("Socket disconnected:", reason);
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
    activeToken = null;
  }
};
