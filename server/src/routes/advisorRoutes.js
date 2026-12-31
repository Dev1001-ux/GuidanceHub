const express = require("express");
const {
  getAdvisors,
  getAdvisorById,
} = require("../controllers/advisorController");

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/", protect, authorize("student"), getAdvisors);
router.get("/:id", protect, authorize("student"), getAdvisorById);

module.exports = router;