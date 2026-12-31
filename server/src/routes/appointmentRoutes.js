
const express = require("express");

const {
  createAppointment,
  getMyAppointments,
  updateAppointmentStatus,
  hideExpiredAppointment,
} = require("../controllers/appointmentController");

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const router = express.Router();

router.post(
  "/",
  protect,
  authorize("student"),
  createAppointment
);

router.get(
  "/my",
  protect,
  authorize("student", "advisor"),
  getMyAppointments
);

router.patch(
  "/:id/status",
  protect,
  authorize("advisor"),
  updateAppointmentStatus
);

// Hide an expired appointment from the current user's Chat list
router.delete(
  "/:id/expired",
  protect,
  authorize("student", "advisor"),
  hideExpiredAppointment
);

module.exports = router;
