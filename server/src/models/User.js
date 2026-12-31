
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false,
    },

    role: {
      type: String,
      enum: ["student", "advisor", "admin"],
      default: "student",
    },

    profile: {
      bio: {
        type: String,
        default: "",
      },

      interests: {
        type: [String],
        default: [],
      },

      academicHistory: {
        type: [String],
        default: [],
      },

      careerGoals: {
        type: String,
        default: "",
      },

      specialization: {
        type: String,
        default: "",
      },
    },

    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);
