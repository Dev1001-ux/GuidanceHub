
const Appointment = require("../models/Appointment");

// ==========================================
// CREATE APPOINTMENT (Student)
// ==========================================
const createAppointment = async (req, res) => {
  try {
    const {
      advisor,
      scheduledAt,
      duration,
      note,
    } = req.body;

    if (!advisor || !scheduledAt || !duration) {
      return res.status(400).json({
        message: "Please provide advisor, scheduledAt and duration",
      });
    }

    const appointmentDate = new Date(scheduledAt);

    if (isNaN(appointmentDate.getTime())) {
      return res.status(400).json({
        message: "Invalid appointment date",
      });
    }

    if (appointmentDate <= new Date()) {
      return res.status(400).json({
        message: "Appointment must be scheduled in the future",
      });
    }

    if (
      !Number.isInteger(Number(duration)) ||
      Number(duration) < 15 ||
      Number(duration) > 180
    ) {
      return res.status(400).json({
        message: "Duration must be between 15 and 180 minutes",
      });
    }

    const User = require("../models/User");

    const advisorUser = await User.findOne({
      _id: advisor,
      role: "advisor",
    });

    if (!advisorUser) {
      return res.status(404).json({
        message: "Advisor not found",
      });
    }

    const appointment = await Appointment.create({
      student: req.user._id,
      advisor,
      scheduledAt: appointmentDate,
      duration: Number(duration),
      note: note || "",
      status: "pending",
    });

    const populatedAppointment = await Appointment.findById(
      appointment._id
    )
      .populate("student", "name email")
      .populate("advisor", "name email profile.specialization");

    return res.status(201).json({
      message: "Appointment created successfully",
      appointment: populatedAppointment,
    });
  } catch (error) {
    console.error("Create appointment error:", error);

    return res.status(500).json({
      message: "Server error",
    });
  }
};

// ==========================================
// GET MY APPOINTMENTS (Student / Advisor)
// ==========================================
const getMyAppointments = async (req, res) => {
  try {
    const filter =
      req.user.role === "student"
        ? { student: req.user._id }
        : { advisor: req.user._id };

    // Hide deleted conversations only when fetching Chat appointments.
    if (req.query.forChat === "true") {
      filter.hiddenFor = { $ne: req.user._id };
    }

    const appointments = await Appointment.find(filter)
      .populate("student", "name email")
      .populate("advisor", "name email profile.specialization")
      .sort({ scheduledAt: 1 });

    return res.status(200).json({
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    console.error("Get appointments error:", error);

    return res.status(500).json({
      message: "Server error",
    });
  }
};

// ==========================================
// UPDATE APPOINTMENT STATUS (Advisor)
// ==========================================
const updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "accepted",
      "rejected",
      "completed",
      "cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid appointment status",
      });
    }

    const appointment = await Appointment.findOne({
      _id: req.params.id,
      advisor: req.user._id,
    });

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found",
      });
    }

    appointment.status = status;

    await appointment.save();

    const updatedAppointment = await Appointment.findById(
      appointment._id
    )
      .populate("student", "name email")
      .populate("advisor", "name email profile.specialization");

    return res.status(200).json({
      message: "Appointment status updated successfully",
      appointment: updatedAppointment,
    });
  } catch (error) {
    console.error("Update appointment status error:", error);

    return res.status(500).json({
      message: "Server error",
    });
  }
};

// ==========================================
// HIDE EXPIRED APPOINTMENT (Chat)
// ==========================================
const hideExpiredAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findOne({
      _id: req.params.id,
      $or: [
        { student: req.user._id },
        { advisor: req.user._id },
      ],
    });

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found",
      });
    }

    // Check whether the appointment has expired.
    const appointmentEndTime =
      new Date(appointment.scheduledAt).getTime() +
      Number(appointment.duration) * 60 * 1000;

    if (Date.now() < appointmentEndTime) {
      return res.status(400).json({
        message: "Only expired appointments can be hidden",
      });
    }

    // Add current user to hiddenFor without affecting the other user.
    appointment.hiddenFor = appointment.hiddenFor || [];

    const alreadyHidden = appointment.hiddenFor.some(
      (userId) => userId.toString() === req.user._id.toString()
    );

    if (!alreadyHidden) {
      appointment.hiddenFor.push(req.user._id);
      await appointment.save();
    }

    return res.status(200).json({
      message: "Expired appointment hidden successfully",
      appointmentId: appointment._id,
    });
  } catch (error) {
    console.error("Hide expired appointment error:", error);

    return res.status(500).json({
      message: "Server error",
    });
  }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================
module.exports = {
  createAppointment,
  getMyAppointments,
  updateAppointmentStatus,
  hideExpiredAppointment,
};
