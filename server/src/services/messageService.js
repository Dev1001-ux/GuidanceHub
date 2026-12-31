
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");
const Message = require("../models/Message");

const sendMessageService = async ({ appointmentId, senderId, text }) => {
  // Validate appointment ID
  if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
    throw new Error("Invalid appointment ID");
  }

  // Validate message text
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Message text is required");
  }

  if (text.trim().length > 2000) {
    throw new Error("Message cannot exceed 2000 characters");
  }

  // Find an approved appointment involving this user
  const appointment = await Appointment.findOne({
    _id: appointmentId,
    status: "approved",
    $or: [
      { student: senderId },
      { advisor: senderId },
    ],
  });

  if (!appointment) {
    throw new Error("Approved appointment not found");
  }

  // Identify the receiver
  const receiverId = appointment.student.equals(senderId)
    ? appointment.advisor
    : appointment.student;

  // Save message
  const message = await Message.create({
    appointment: appointment._id,
    sender: senderId,
    receiver: receiverId,
    text: text.trim(),
  });

  // Return populated message
  const populatedMessage = await Message.findById(message._id)
    .populate("sender", "name role")
    .populate("receiver", "name role");

  return populatedMessage;
};

module.exports = {
  sendMessageService,
};
