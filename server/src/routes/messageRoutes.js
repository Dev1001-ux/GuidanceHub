
const express = require("express");
const {
  getMessages,
  sendMessage,
} = require("../controllers/messageController");

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const router = express.Router();

router.get(
  "/:appointmentId",
  protect,
  authorize("student", "advisor"),
  getMessages
);

router.post(
  "/:appointmentId",
  protect,
  authorize("student", "advisor"),
  sendMessage
);

module.exports = router;
