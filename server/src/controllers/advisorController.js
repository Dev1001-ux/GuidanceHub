const User = require("../models/User");

// Get all advisors
const getAdvisors = async (req, res) => {
  try {
    const { search, specialization } = req.query;

    const filter = {
      role: "advisor",
    };

    if (specialization) {
      filter["profile.specialization"] = {
        $regex: specialization,
        $options: "i",
      };
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { "profile.specialization": { $regex: search, $options: "i" } },
        { "profile.bio": { $regex: search, $options: "i" } },
      ];
    }

    const advisors = await User.find(filter).select(
      "name role profile.bio profile.interests profile.specialization"
    );

    res.status(200).json({
      count: advisors.length,
      advisors,
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
    });
  }
};

// Get one advisor by ID
const getAdvisorById = async (req, res) => {
  try {
    const advisor = await User.findOne({
      _id: req.params.id,
      role: "advisor",
    }).select("name role profile.bio profile.interests profile.specialization");

    if (!advisor) {
      return res.status(404).json({
        message: "Advisor not found",
      });
    }

    res.status(200).json({
      advisor,
    });
  } catch (error) {
    res.status(400).json({
      message: "Invalid advisor ID",
    });
  }
};

module.exports = {
  getAdvisors,
  getAdvisorById,
};