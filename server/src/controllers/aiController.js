const { generateRecommendations } = require("../services/ollamaService");
const Recommendation = require("../models/Recommendation");

// Generate recommendations and save them in MongoDB
const getRecommendations = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "AI recommendations are available only to students.",
      });
    }

    const user = req.user;

    const profile = {
      name: user.name || "Student",
      bio: user.profile?.bio || "",
      interests: user.profile?.interests || [],
      academicHistory: user.profile?.academicHistory || [],
      careerGoals: user.profile?.careerGoals || "",
      specialization: user.profile?.specialization || "",
    };

    // Generate recommendations using Ollama
    const recommendations = await generateRecommendations(profile);

    // Save generated recommendations in MongoDB
    const savedRecommendation = await Recommendation.create({
      user: user._id,
      summary: recommendations.summary,
      careerPaths: recommendations.careerPaths,
      recommendedCourses: recommendations.recommendedCourses,
      suggestedSkills: recommendations.suggestedSkills,
      nextSteps: recommendations.nextSteps,
    });

    return res.status(200).json({
      success: true,
      message: "AI recommendations generated and saved successfully",
      recommendationId: savedRecommendation._id,
      recommendations: savedRecommendation,
    });

  } catch (error) {
    console.error("AI Recommendation Error:", error);

    if (
      error.name === "TimeoutError" ||
      error.name === "AbortError"
    ) {
      return res.status(504).json({
        success: false,
        message: "AI generation timed out. Please try again.",
      });
    }

    if (
      error.cause?.code === "ECONNREFUSED" ||
      error.message?.includes("fetch failed")
    ) {
      return res.status(503).json({
        success: false,
        message: "Ollama is unavailable. Please ensure Ollama is running.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to generate or save recommendations.",
    });
  }
};


// Retrieve the logged-in student's recommendation history
const getRecommendationHistory = async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Recommendation history is available only to students.",
      });
    }

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      50
    );

    const history = await Recommendation.find({
      user: req.user._id,
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      count: history.length,
      history,
    });

  } catch (error) {
    console.error("Recommendation History Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve recommendation history.",
    });
  }
};


module.exports = {
  getRecommendations,
  getRecommendationHistory,
};