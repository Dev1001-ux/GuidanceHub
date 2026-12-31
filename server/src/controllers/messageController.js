
const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");

const {
  sendMessageService,
} = require("../services/messageService");

// GET messages for an approved appointment
const getMessages = async (req, res) => {
  try {
    const appointmentId = req.params.appointmentId;

    if (!mongoose.Types.ObjectId.isValid(appointmentId)) {
      return res.status(400).json({
        message: "Invalid appointment ID",
      });
    }

    const appointment = await Appointment.findOne({
      _id: appointmentId,
      status: "approved",
      $or: [
        { student: req.user._id },
        { advisor: req.user._id },
      ],
    });

    if (!appointment) {
      return res.status(404).json({
        message: "Approved appointment not found",
      });
    }

    const messages = await require("../models/Message")
      .find({ appointment: appointment._id })
      .populate("sender", "name role")
      .populate("receiver", "name role")
      .sort({ createdAt: 1 });

    res.status(200).json({
      count: messages.length,
      messages,
    });
  } catch (error) {
    console.error("Get messages error:", error);

    res.status(500).json({
      message: "Server error",
    });
  }
};

// POST a message
const sendMessage = async (req, res) => {
  try {
    const message = await sendMessageService({
      appointmentId: req.params.appointmentId,
      senderId: req.user._id,
      text: req.body.text,
    });

    res.status(201).json({
      message: "Message sent",
      data: message,
    });
  } catch (error) {
    console.error("Send message error:", error);

    const clientErrors = [
      "Invalid appointment ID",
      "Message text is required",
      "Message cannot exceed 2000 characters",
      "Approved appointment not found",
    ];

    res.status(clientErrors.includes(error.message) ? 400 : 500).json({
      message: error.message || "Server error",
    });
  }
};

module.exports = {
  getMessages,
  sendMessage,
};
