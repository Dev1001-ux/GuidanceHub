
const express = require("express");

const {
  register,
  login,
} = require("../controllers/authController");

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);

router.get("/me", protect, (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

router.get(
  "/student",
  protect,
  authorize("student"),
  (req, res) => {
    res.json({
      message: "Student access granted",
    });
  }
);

router.get(
  "/advisor",
  protect,
  authorize("advisor"),
  (req, res) => {
    res.json({
      message: "Advisor access granted",
    });
  }
);

module.exports = router;

