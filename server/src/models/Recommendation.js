const mongoose = require("mongoose");

const recommendationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    summary: {
      type: String,
      required: true,
    },

    careerPaths: [
      {
        title: {
          type: String,
          required: true,
        },
        description: String,
        requiredSkills: [String],
        learningPath: [String],
      },
    ],

    recommendedCourses: [
      {
        title: {
          type: String,
          required: true,
        },
        reason: String,
      },
    ],

    suggestedSkills: [
      {
        name: {
          type: String,
          required: true,
        },
        importance: String,
      },
    ],

    nextSteps: [String],
  },
  {
    timestamps: true,
  }
);

// Quickly retrieve the latest recommendations for a student.
recommendationSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model(
  "Recommendation",
  recommendationSchema
);