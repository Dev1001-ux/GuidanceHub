const express = require("express");
const protect = require("../middleware/authMiddleware");

const {
  getRecommendations,
  getRecommendationHistory,
} = require("../controllers/aiController");

const router = express.Router();

// Generate and save AI recommendations
router.post("/recommendations", protect, getRecommendations);

// Get previously saved recommendations
router.get("/history", protect, getRecommendationHistory);

module.exports = router;