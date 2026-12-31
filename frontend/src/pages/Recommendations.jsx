import { useEffect, useState } from "react";
import {
  Sparkles,
  BrainCircuit,
  BriefcaseBusiness,
  BookOpen,
  Lightbulb,
  ArrowRight,
  RefreshCw,
  Clock,
  CheckCircle2,
} from "lucide-react";

import api from "../services/api";
import "./Recommendations.css";

function Recommendations() {
  const [history, setHistory] = useState([]);
  const [selectedRecommendation, setSelectedRecommendation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  // Fetch saved recommendation history
  const fetchHistory = async () => {
    try {
      setError("");

      const response = await api.get("/ai/history");

      const records = response.data.history || [];

      setHistory(records);

      if (records.length > 0) {
        setSelectedRecommendation((current) => {
          if (current) {
            return (
              records.find((item) => item._id === current._id) ||
              records[0]
            );
          }

          return records[0];
        });
      } else {
        setSelectedRecommendation(null);
      }
    } catch (err) {
      console.error("Failed to fetch recommendation history:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load your recommendation history."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // Generate new AI recommendations
  const handleGenerate = async () => {
    try {
      setGenerating(true);
      setError("");

      const response = await api.post("/ai/recommendations", {});

      const newRecommendation = response.data.recommendations;

      setHistory((previous) => [
        newRecommendation,
        ...previous,
      ]);

      setSelectedRecommendation(newRecommendation);
    } catch (err) {
      console.error("Failed to generate recommendations:", err);

      setError(
        err.response?.data?.message ||
          "Unable to generate recommendations. Please try again."
      );
    } finally {
      setGenerating(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="recommendations-page">
        <div className="recommendations-loading">
          <RefreshCw className="spin" size={28} />
          <p>Loading your recommendations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="recommendations-page">

      {/* Page Header */}
      <div className="recommendations-header">
        <div>
          <span className="recommendations-eyebrow">
            PERSONALIZED GUIDANCE
          </span>

          <h1>AI Recommendations</h1>

          <p>
            Discover career opportunities, improve your skills,
            and plan your learning journey.
          </p>
        </div>

        <button
          className="generate-btn"
          onClick={handleGenerate}
          disabled={generating}
        >
          {generating ? (
            <>
              <RefreshCw size={18} className="spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles size={18} />
              Generate Recommendations
            </>
          )}
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="recommendations-error">
          {error}
        </div>
      )}

      {/* Empty State */}
      {!selectedRecommendation && (
        <div className="recommendations-empty">
          <div className="empty-icon">
            <BrainCircuit size={42} />
          </div>

          <h2>Your career journey starts here</h2>

          <p>
            Generate your first AI recommendation based on your
            academic profile, interests, and career goals.
          </p>

          <button
            className="generate-btn"
            onClick={handleGenerate}
            disabled={generating}
          >
            <Sparkles size={18} />
            {generating
              ? "Generating..."
              : "Generate My Recommendations"}
          </button>
        </div>
      )}

      {/* Recommendation Content */}
      {selectedRecommendation && (
        <>
          {/* Summary */}
          <section className="recommendation-summary">
            <div className="section-heading">
              <BrainCircuit size={22} />
              <h2>Your Career Summary</h2>
            </div>

            <p>{selectedRecommendation.summary}</p>

            <div className="recommendation-date">
              <Clock size={15} />
              Generated on{" "}
              {formatDate(selectedRecommendation.createdAt)}
            </div>
          </section>

          {/* Career Paths */}
          <section className="recommendation-section">
            <div className="section-heading">
              <BriefcaseBusiness size={22} />
              <h2>Recommended Career Paths</h2>
            </div>

            <div className="career-grid">
              {(selectedRecommendation.careerPaths || []).map(
                (career, index) => (
                  <div className="career-card" key={index}>
                    <div className="career-number">
                      0{index + 1}
                    </div>

                    <h3>{career.title}</h3>

                    <p>{career.description}</p>

                    <h4>Required Skills</h4>

                    <div className="skill-tags">
                      {(career.requiredSkills || []).map(
                        (skill, skillIndex) => (
                          <span key={skillIndex}>{skill}</span>
                        )
                      )}
                    </div>

                    {career.learningPath?.length > 0 && (
                      <>
                        <h4>Learning Path</h4>

                        <ul className="learning-list">
                          {career.learningPath.map(
                            (step, stepIndex) => (
                              <li key={stepIndex}>
                                <ArrowRight size={15} />
                                {step}
                              </li>
                            )
                          )}
                        </ul>
                      </>
                    )}
                  </div>
                )
              )}
            </div>
          </section>

          {/* Recommended Courses */}
          <section className="recommendation-section">
            <div className="section-heading">
              <BookOpen size={22} />
              <h2>Recommended Courses</h2>
            </div>

            <div className="course-grid">
              {(selectedRecommendation.recommendedCourses || []).map(
                (course, index) => (
                  <div className="course-card" key={index}>
                    <div className="course-icon">
                      <BookOpen size={22} />
                    </div>

                    <h3>{course.title}</h3>

                    <p>{course.reason}</p>
                  </div>
                )
              )}
            </div>
          </section>

          {/* Suggested Skills */}
          <section className="recommendation-section">
            <div className="section-heading">
              <Lightbulb size={22} />
              <h2>Skills You Should Develop</h2>
            </div>

            <div className="suggested-skills">
              {(selectedRecommendation.suggestedSkills || []).map(
                (skill, index) => (
                  <div className="suggested-skill-card" key={index}>
                    <div className="skill-check">
                      <CheckCircle2 size={20} />
                    </div>

                    <div>
                      <h3>{skill.name}</h3>
                      <p>{skill.importance}</p>
                    </div>
                  </div>
                )
              )}
            </div>
          </section>

          {/* Next Steps */}
          <section className="recommendation-section next-steps-section">
            <div className="section-heading">
              <CheckCircle2 size={22} />
              <h2>Your Next Steps</h2>
            </div>

            <div className="next-steps-list">
              {(selectedRecommendation.nextSteps || []).map(
                (step, index) => (
                  <div className="next-step" key={index}>
                    <span>{index + 1}</span>
                    <p>{step}</p>
                  </div>
                )
              )}
            </div>
          </section>
        </>
      )}

      {/* Recommendation History */}
      {history.length > 0 && (
        <section className="recommendation-history">
          <div className="section-heading">
            <Clock size={22} />
            <h2>Recommendation History</h2>
          </div>

          <div className="history-list">
            {history.map((item) => (
              <button
                key={item._id}
                className={`history-item ${
                  selectedRecommendation?._id === item._id
                    ? "selected"
                    : ""
                }`}
                onClick={() => setSelectedRecommendation(item)}
              >
                <div className="history-icon">
                  <Sparkles size={19} />
                </div>

                <div className="history-details">
                  <h3>AI Career Recommendations</h3>
                  <p>{formatDate(item.createdAt)}</p>
                </div>

                <ArrowRight size={18} />
              </button>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}

export default Recommendations;