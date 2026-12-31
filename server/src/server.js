
require("dotenv").config();

const http = require("http");
const jwt = require("jsonwebtoken");
const { randomUUID } = require("crypto");
const { Server } = require("socket.io");

const app = require("./app");
const connectDB = require("./config/db");
const Appointment = require("./models/Appointment");

const {
  sendMessageService,
} = require("./services/messageService");

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Store pending video-call invitations
const pendingCallInvites = new Map();

// Socket authentication
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;

  if (!token) {
    return next(new Error("Authentication token missing"));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    socket.user = {
      id: decoded.id || decoded._id || decoded.userId,
    };

    if (!socket.user.id) {
      return next(new Error("User ID missing from token"));
    }

    next();
  } catch (error) {
    next(new Error("Invalid token"));
  }
});

// Socket connection
io.on("connection", (socket) => {
  console.log("User connected:", socket.user.id);

  // Private room for receiving notifications
  socket.join(`user-${socket.user.id}`);

  // =====================================
  // CHAT EVENTS
  // =====================================

  socket.on("join-chat", async ({ appointmentId } = {}) => {
    try {
      if (!appointmentId) {
        return socket.emit("chat-error", {
          message: "Appointment ID is required.",
        });
      }

      const appointment = await Appointment.findById(appointmentId);

      if (!appointment || appointment.status !== "approved") {
        return socket.emit("chat-error", {
          message: "Chat is unavailable for this appointment.",
        });
      }

      const userId = socket.user.id;

      const isParticipant =
        appointment.student.toString() === userId ||
        appointment.advisor.toString() === userId;

      if (!isParticipant) {
        return socket.emit("chat-error", {
          message: "You are not authorized to join this chat.",
        });
      }

      socket.join(`chat-${appointmentId}`);

      socket.emit("chat-joined", {
        appointmentId,
      });
    } catch (error) {
      console.error("Join chat error:", error);

      socket.emit("chat-error", {
        message: "Unable to join chat.",
      });
    }
  });

  socket.on("leave-chat", ({ appointmentId } = {}) => {
    if (appointmentId) {
      socket.leave(`chat-${appointmentId}`);
    }
  });

  socket.on("send-message", async ({ appointmentId, text }, callback) => {
    try {
      if (!appointmentId || !text?.trim()) {
        const error = {
          message: "Appointment ID and message are required.",
        };

        if (typeof callback === "function") {
          callback(error);
        }

        return socket.emit("chat-error", error);
      }

      const message = await sendMessageService({
        appointmentId,
        senderId: socket.user.id,
        text: text.trim(),
      });

      io.to(`chat-${appointmentId}`).emit("receive-message", message);

      if (typeof callback === "function") {
        callback(null, message);
      }
    } catch (error) {
      console.error("Send message error:", error);

      const response = {
        message: error.message || "Unable to send message.",
      };

      if (typeof callback === "function") {
        callback(response);
      }

      socket.emit("chat-error", response);
    }
  });

  // =====================================
  // INCOMING VIDEO CALL EVENTS
  // =====================================

  // Send a video call invitation
  socket.on("call-invite", async ({ appointmentId } = {}) => {
    try {
      if (!appointmentId) {
        return socket.emit("call-error", {
          message: "Appointment ID is required.",
        });
      }

      const appointment = await Appointment.findById(appointmentId)
        .populate("student", "name email")
        .populate("advisor", "name email");

      if (!appointment || appointment.status !== "approved") {
        return socket.emit("call-error", {
          message: "This appointment is unavailable for video calling.",
        });
      }

      if (!appointment.student || !appointment.advisor) {
        return socket.emit("call-error", {
          message: "Appointment participants could not be found.",
        });
      }

      const callerId = socket.user.id;
      const studentId = appointment.student._id.toString();
      const advisorId = appointment.advisor._id.toString();

      let receiver;

      if (callerId === studentId) {
        receiver = appointment.advisor;
      } else if (callerId === advisorId) {
        receiver = appointment.student;
      } else {
        return socket.emit("call-error", {
          message: "You are not a participant in this appointment.",
        });
      }

      const receiverId = receiver._id.toString();

      // Prevent duplicate pending invitations
      const existingInvite = [...pendingCallInvites.values()].find(
        (invite) => invite.appointmentId === appointmentId
      );

      if (existingInvite) {
        return socket.emit("call-error", {
          message: "A call invitation is already pending.",
        });
      }

      const inviteId = randomUUID();

      const callerName =
        callerId === studentId
          ? appointment.student.name
          : appointment.advisor.name;

      const invite = {
        inviteId,
        appointmentId,
        callerId,
        receiverId,
        callerName,
        createdAt: Date.now(),
      };

      pendingCallInvites.set(inviteId, invite);

      // Send invitation ID back to caller for cancellation
      socket.emit("call-invite-sent", {
        inviteId,
        appointmentId,
      });

      // Automatically expire invitation after 30 seconds
      setTimeout(() => {
        const currentInvite = pendingCallInvites.get(inviteId);

        if (!currentInvite) return;

        pendingCallInvites.delete(inviteId);

        // Notify caller
        io.to(`user-${callerId}`).emit("call-rejected", {
          inviteId,
          appointmentId,
          reason: "Call invitation timed out.",
        });

        // Dismiss receiver popup
        io.to(`user-${receiverId}`).emit("call-invite-cancelled", {
          inviteId,
          appointmentId,
          reason: "Call invitation expired.",
        });

        console.log("Call invitation expired:", inviteId);
      }, 30000);

      // Notify receiver
      io.to(`user-${receiverId}`).emit("incoming-call", {
        inviteId,
        appointmentId,
        callerName,
      });

      console.log("Call invitation sent:", inviteId);
    } catch (error) {
      console.error("Call invitation error:", error);

      socket.emit("call-error", {
        message: "Unable to send the call invitation.",
      });
    }
  });

  // Cancel an outgoing invitation
  socket.on("cancel-call-invite", ({ inviteId } = {}) => {
    try {
      if (!inviteId) {
        return socket.emit("call-error", {
          message: "Invitation ID is required.",
        });
      }

      const invite = pendingCallInvites.get(inviteId);

      if (!invite || invite.callerId !== socket.user.id) {
        return socket.emit("call-error", {
          message: "This invitation cannot be cancelled.",
        });
      }

      pendingCallInvites.delete(inviteId);

      // Notify receiver to dismiss popup
      io.to(`user-${invite.receiverId}`).emit("call-invite-cancelled", {
        inviteId,
        appointmentId: invite.appointmentId,
        reason: "The caller cancelled the invitation.",
      });

      // Confirm cancellation to caller
      socket.emit("call-invite-cancelled", {
        inviteId,
        appointmentId: invite.appointmentId,
        reason: "Call invitation cancelled.",
      });

      console.log("Call invitation cancelled:", inviteId);
    } catch (error) {
      console.error("Cancel call invitation error:", error);

      socket.emit("call-error", {
        message: "Unable to cancel the call invitation.",
      });
    }
  });

  // Accept incoming call
  socket.on("accept-call", ({ inviteId } = {}) => {
    try {
      const invite = pendingCallInvites.get(inviteId);

      if (!invite || invite.receiverId !== socket.user.id) {
        return socket.emit("call-error", {
          message: "This call invitation is no longer valid.",
        });
      }

      pendingCallInvites.delete(inviteId);

      const acceptedData = {
        inviteId,
        appointmentId: invite.appointmentId,
      };

      io.to(`user-${invite.callerId}`).emit(
        "call-accepted",
        acceptedData
      );

      socket.emit("call-accepted", acceptedData);

      console.log("Call accepted:", inviteId);
    } catch (error) {
      console.error("Accept call error:", error);

      socket.emit("call-error", {
        message: "Unable to accept this call.",
      });
    }
  });

  // Reject incoming call
  socket.on("reject-call", ({ inviteId } = {}) => {
    try {
      const invite = pendingCallInvites.get(inviteId);

      if (!invite || invite.receiverId !== socket.user.id) {
        return socket.emit("call-error", {
          message: "This call invitation is no longer valid.",
        });
      }

      pendingCallInvites.delete(inviteId);

      io.to(`user-${invite.callerId}`).emit("call-rejected", {
        inviteId,
        appointmentId: invite.appointmentId,
        reason: "The other participant declined the call.",
      });

      console.log("Call rejected:", inviteId);
    } catch (error) {
      console.error("Reject call error:", error);
    }
  });

  // =====================================
  // WEBRTC VIDEO CALL EVENTS
  // =====================================

  // Join video call room
  socket.on("join-call", async ({ roomId } = {}) => {
    try {
      if (!roomId) {
        return socket.emit("call-error", {
          message: "Room ID is required.",
        });
      }

      const appointment = await Appointment.findById(roomId);

      if (!appointment || appointment.status !== "approved") {
        return socket.emit("call-error", {
          message: "This appointment is not approved.",
        });
      }

      const userId = socket.user.id;

      const isParticipant =
        appointment.student.toString() === userId ||
        appointment.advisor.toString() === userId;

      if (!isParticipant) {
        return socket.emit("call-error", {
          message: "You are not authorized to join this call.",
        });
      }

      const room = io.sockets.adapter.rooms.get(roomId);

      if (room && room.size >= 2 && !room.has(socket.id)) {
        return socket.emit("call-error", {
          message: "The call room is already full.",
        });
      }

      socket.join(roomId);
      socket.data.roomId = roomId;

      socket.emit("call-joined", {
        roomId,
      });

      socket.to(roomId).emit("user-joined", {
        userId,
      });

      console.log(`${userId} joined call room ${roomId}`);
    } catch (error) {
      console.error("Join call error:", error);

      socket.emit("call-error", {
        message: "Unable to join video call.",
      });
    }
  });

  // WebRTC offer
  socket.on("webrtc-offer", ({ roomId, offer } = {}) => {
    if (socket.data.roomId !== roomId) return;

    socket.to(roomId).emit("webrtc-offer", {
      offer,
      senderId: socket.user.id,
    });
  });

  // WebRTC answer
  socket.on("webrtc-answer", ({ roomId, answer } = {}) => {
    if (socket.data.roomId !== roomId) return;

    socket.to(roomId).emit("webrtc-answer", {
      answer,
      senderId: socket.user.id,
    });
  });

  // ICE candidates
  socket.on("ice-candidate", ({ roomId, candidate } = {}) => {
    if (socket.data.roomId !== roomId) return;

    socket.to(roomId).emit("ice-candidate", {
      candidate,
      senderId: socket.user.id,
    });
  });

  // Leave video call
  socket.on("leave-call", ({ roomId } = {}) => {
    if (!roomId || socket.data.roomId !== roomId) return;

    socket.to(roomId).emit("user-left", {
      userId: socket.user.id,
    });

    socket.leave(roomId);
    delete socket.data.roomId;

    console.log(`${socket.user.id} left call room ${roomId}`);
  });

  // Handle socket disconnecting
  socket.on("disconnecting", () => {
    const roomId = socket.data.roomId;

    if (roomId) {
      socket.to(roomId).emit("user-left", {
        userId: socket.user.id,
      });
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.user.id);
  });
});

// =====================================
// SERVER STARTUP
// =====================================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup error:", error);
    process.exit(1);
  }
};

startServer();
