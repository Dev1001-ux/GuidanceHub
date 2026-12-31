
const OLLAMA_URL = process.env.OLLAMA_URL || "http://127.0.0.1:11434";
const MODEL_NAME = process.env.OLLAMA_MODEL || "qwen2.5:1.5b";

const generateRecommendations = async (studentProfile) => {
  const prompt = `
You are an experienced academic and career advisor.

Analyze the following student's academic profile and generate
personalized recommendations.

STUDENT PROFILE:
Name: ${studentProfile.name}
Specialization: ${studentProfile.specialization}
Academic History: ${studentProfile.academicHistory.join(", ")}
Interests: ${studentProfile.interests.join(", ")}
Career Goals: ${studentProfile.careerGoals}
Bio: ${studentProfile.bio}

Return ONLY valid JSON using this exact structure:

{
  "summary": "A short assessment of the student",
  "careerPaths": [
    {
      "title": "Career name",
      "description": "Career description",
      "requiredSkills": ["Skill 1", "Skill 2"],
      "learningPath": ["Step 1", "Step 2"]
    }
  ],
  "recommendedCourses": [
    {
      "title": "Course or subject",
      "reason": "Why this is recommended"
    }
  ],
  "suggestedSkills": [
    {
      "name": "Skill name",
      "importance": "Why the skill matters"
    }
  ],
  "nextSteps": [
    "Action 1",
    "Action 2"
  ]
}

Provide 3 career paths, 3 recommended courses,
4 suggested skills, and 3 next steps.

Base your recommendations on the student's actual profile.
Do not invent qualifications, achievements, or experience.
If information is missing, mention that recommendations
are preliminary and explain what additional information
would help.
`;

  const response = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
body: JSON.stringify({
  model: MODEL_NAME,
  prompt,
  stream: false,
  format: "json",

  keep_alive: "10m",

  options: {
    temperature: 0.3,
    num_predict: 800,
    num_ctx: 2048,
  },
}),
    signal: AbortSignal.timeout(120000),
  });

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Ollama API error (${response.status}): ${errorText}`
    );
  }

  const data = await response.json();

  if (!data.response) {
    throw new Error("Ollama returned an empty response");
  }

  try {
    return JSON.parse(data.response);
  } catch {
    throw new Error("Ollama returned invalid JSON");
  }
};

module.exports = { generateRecommendations };
