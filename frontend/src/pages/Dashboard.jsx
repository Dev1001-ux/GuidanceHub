
import {
  Users,
  CalendarDays,
  Star,
  Rocket,
  ArrowRight,
  Clock,
  Sparkles,
  Cpu,
  Search,
  Zap,
  Quote,
  GraduationCap,
  X,
} from "lucide-react";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./Dashboard.css";

const stats = [
  {
    icon: Users,
    value: "12+",
    label: "Expert Advisors",
    className: "blue",
  },
  {
    icon: CalendarDays,
    value: "3",
    label: "Upcoming Appointments",
    className: "cyan",
  },
  {
    icon: Star,
    value: "4.8",
    label: "Avg Advisor Rating",
    className: "yellow",
  },
  {
    icon: Rocket,
    value: "100%",
    label: "Student Satisfaction",
    className: "purple",
  },
];

function getLocalDateTimeMinimum() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());

  return now.toISOString().slice(0, 16);
}

function Dashboard() {
  const [advisors, setAdvisors] = useState([]);
  const [loadingAdvisors, setLoadingAdvisors] = useState(true);
  const [advisorError, setAdvisorError] = useState("");

  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [appointmentError, setAppointmentError] = useState("");

  const [selectedAdvisor, setSelectedAdvisor] = useState(null);
  const [scheduledAt, setScheduledAt] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("30");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingMessage, setBookingMessage] = useState("");
  const [bookingError, setBookingError] = useState("");

  const navigate = useNavigate();

  const fetchAdvisors = async () => {
    try {
      const response = await api.get("/advisors");
      setAdvisors(response.data.advisors || []);
    } catch (error) {
      setAdvisorError(
        error.response?.data?.message || "Failed to load advisors"
      );
    } finally {
      setLoadingAdvisors(false);
    }
  };

  const fetchAppointments = async () => {
    try {
      const response = await api.get("/appointments/my");
      setAppointments(response.data.appointments || []);
      setAppointmentError("");
    } catch (error) {
      setAppointmentError(
        error.response?.data?.message || "Failed to load appointments"
      );
    } finally {
      setLoadingAppointments(false);
    }
  };

  useEffect(() => {
    fetchAdvisors();
    fetchAppointments();
  }, []);

  const openBookingModal = (advisor) => {
    setSelectedAdvisor(advisor);
    setScheduledAt("");
    setDurationMinutes("30");
    setBookingMessage("");
    setBookingError("");
  };

  const closeBookingModal = () => {
    if (!bookingLoading) {
      setSelectedAdvisor(null);
    }
  };

  const handleBooking = async (event) => {
    event.preventDefault();

    if (!selectedAdvisor || !scheduledAt) {
      setBookingError("Please select a date and time.");
      return;
    }

    const selectedDate = new Date(scheduledAt);

    if (selectedDate <= new Date()) {
      setBookingError("Please select a future date and time.");
      return;
    }

    setBookingLoading(true);
    setBookingError("");
    setBookingMessage("");

    try {
      await api.post("/appointments", {
        advisorId: selectedAdvisor._id,
        scheduledAt: selectedDate.toISOString(),
        durationMinutes: Number(durationMinutes),
      });

      setBookingMessage("Appointment booked successfully!");

      await fetchAppointments();

      setTimeout(() => {
        setSelectedAdvisor(null);
      }, 1000);
    } catch (error) {
      setBookingError(
        error.response?.data?.message || "Failed to book appointment."
      );
    } finally {
      setBookingLoading(false);
    }
  };

  const formatAppointmentDate = (date) => {
    return new Date(date).toLocaleDateString("en-IN", {
      month: "short",
      day: "2-digit",
    });
  };

  const formatAppointmentTime = (date, duration) => {
    const start = new Date(date);
    const end = new Date(start.getTime() + duration * 60000);

    const options = {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    };

    return `${start.toLocaleTimeString("en-IN", options)} – ${end.toLocaleTimeString(
      "en-IN",
      options
    )}`;
  };

  const nextAppointment = appointments
    .filter(
      (appointment) =>
        new Date(appointment.scheduledAt) > new Date() &&
        appointment.status !== "rejected"
    )
    .sort(
      (a, b) =>
        new Date(a.scheduledAt) - new Date(b.scheduledAt)
    )[0];

  return (
    <div className="dashboard">
      {/* Hero Section */}
      <section className="hero-banner">
        <div className="hero-content">
          <span className="hero-tag">YOUR LEARNING JOURNEY</span>

          <h1>
            Your Academic
            <br />
            <span>Guidance</span> Partner
          </h1>

          <p>
            Connect with expert advisors, get personalized
            recommendations and build your future.
          </p>

          <button
            className="primary-button"
            onClick={() => {
              if (advisors.length > 0) {
                openBookingModal(advisors[0]);
              }
            }}
            disabled={advisors.length === 0}
          >
            Book an Appointment
            <ArrowRight size={18} />
          </button>
        </div>

        <div className="hero-illustration">
          <div className="hero-glow"></div>

          <div className="hero-graduation">
            <GraduationCapIcon />
          </div>

          <div className="hero-orbit orbit-one"></div>
          <div className="hero-orbit orbit-two"></div>

          <div className="hero-floating-icon">
            <Sparkles size={30} />
          </div>

          <div className="hero-floating-book">📚</div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={stat.label}>
              <div className={`stat-icon ${stat.className}`}>
                <Icon size={29} />
              </div>

              <div>
                <h2>{stat.value}</h2>
                <p>{stat.label}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Dashboard Content */}
      <div className="dashboard-content">
        <div className="dashboard-main">
          {/* Advisors Section */}
          <section className="panel advisors-panel">
            <div className="panel-header">
              <div className="panel-title">
                <Star size={21} className="yellow-text" />
                <h2>Available Advisors</h2>
              </div>

              <button onClick={() => navigate("/find-advisors")} className="text-button">
                View All <ArrowRight size={16} />
              </button>
            </div>

            <div className="advisor-grid">
              {loadingAdvisors ? (
                <p>Loading advisors...</p>
              ) : advisorError ? (
                <p>{advisorError}</p>
              ) : advisors.length === 0 ? (
                <p>No advisors available yet.</p>
              ) : (
                advisors.map((advisor) => (
                  <article
                    className="advisor-card"
                    key={advisor._id || advisor.name}
                  >
                    <div className="advisor-avatar">
                      {advisor.name
                        ?.split(" ")
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>

                    <h3>{advisor.name}</h3>

                    <p className="advisor-role">
                      {advisor.profile?.specialization || "Academic Advisor"}
                    </p>

                    <div className="advisor-tags">
                      {advisor.profile?.interests
                        ?.slice(0, 2)
                        .map((tag) => (
                          <span key={tag}>{tag}</span>
                        ))}
                    </div>

                    <button
                      className="advisor-book-button"
                      onClick={() => openBookingModal(advisor)}
                    >
                      Book Appointment
                    </button>
                  </article>
                ))
              )}
            </div>
          </section>

          {/* AI Recommendations */}
          <section className="panel recommendation-panel">
            <div className="panel-header">
              <div className="panel-title">
                <Sparkles size={21} className="purple-text" />
                <h2>AI Course Recommendations</h2>
              </div>

              <span className="ai-badge">
                <Cpu size={13} />
                Powered by OpenAI
              </span>
            </div>

            <div className="recommendation-content">
              <div className="ai-icon">
                <Cpu size={35} />
              </div>

              <div className="recommendation-text">
                <p>Based on your profile, we recommend:</p>

                <h3>
                  Machine Learning, Data Structures & System Design
                </h3>
              </div>

              <button className="primary-button">
                Explore Courses
                <ArrowRight size={16} />
              </button>
            </div>
          </section>
        </div>

        {/* Right Sidebar */}
        <aside className="dashboard-right">
          {/* Appointment Panel */}
          <section className="panel appointment-panel">
            <div className="panel-header">
              <div className="panel-title">
                <CalendarDays size={21} className="cyan-text" />
                <h2>Your Next Appointment</h2>
              </div>

              {nextAppointment && (
                <span
                  className={`appointment-status ${nextAppointment.status}`}
                >
                  {nextAppointment.status}
                </span>
              )}
            </div>

            {loadingAppointments ? (
              <p className="appointment-message">
                Loading appointments...
              </p>
            ) : appointmentError ? (
              <p className="appointment-message error">
                {appointmentError}
              </p>
            ) : !nextAppointment ? (
              <div className="appointment-empty">
                <CalendarDays size={35} />
                <h3>No upcoming appointments</h3>
                <p>Find an advisor and book your first session.</p>
              </div>
            ) : (
              <>
                <div className="appointment-details">
                  <div className="appointment-date">
                    <span>
                      {formatAppointmentDate(
                        nextAppointment.scheduledAt
                      ).split(" ")[0]}
                    </span>

                    <h2>
                      {formatAppointmentDate(
                        nextAppointment.scheduledAt
                      ).split(" ")[1]}
                    </h2>
                  </div>

                  <div className="appointment-info">
                    <h3>Academic Guidance Session</h3>

                    <p>
                      with{" "}
                      {nextAppointment.advisor?.name || "Your Advisor"}
                    </p>

                    <div className="appointment-time">
                      <Clock size={15} />

                      <span>
                        {formatAppointmentTime(
                          nextAppointment.scheduledAt,
                          nextAppointment.durationMinutes
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                <button className="outline-button">
                  View Details <ArrowRight size={15} />
                </button>
              </>
            )}
          </section>


{/* Quick Actions */}
<section className="panel quick-actions-panel">
  <div className="panel-title">
    <Zap size={21} className="blue-text" />
    <h2>Quick Actions</h2>
  </div>

  <div className="quick-actions">
    <button
      type="button"
      onClick={() => {
        document
          .querySelector(".advisors-panel")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
    >
      <Search size={15} />
      Find Advisors
    </button>

    <button
      type="button"
      onClick={() => navigate("/appointments")}
    >
      <CalendarDays size={15} />
      My Appointments
    </button>

    <button
      type="button"
      onClick={() => {
        document
          .querySelector(".recommendation-panel")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
    >
      <Sparkles size={15} />
      Get AI Recommendations
    </button>
  </div>
</section>


          {/* Quote */}
          <section className="panel quote-panel">
            <Quote size={27} className="quote-icon" />

            <blockquote>
              "The best way to predict
              <br />
              your future is to create it."
            </blockquote>

            <p>— GuidanceHub</p>
          </section>
        </aside>
      </div>

      {/* Booking Modal */}
      {selectedAdvisor && (
        <div className="booking-modal-overlay" onClick={closeBookingModal}>
          <div
            className="booking-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="booking-modal-header">
              <div>
                <h2>Book an Appointment</h2>
                <p>with {selectedAdvisor.name}</p>
              </div>

              <button
                type="button"
                className="booking-close-button"
                onClick={closeBookingModal}
                disabled={bookingLoading}
                aria-label="Close booking form"
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleBooking}>
              <label htmlFor="appointment-date">
                Date and Time
              </label>

              <input
                id="appointment-date"
                type="datetime-local"
                value={scheduledAt}
                min={getLocalDateTimeMinimum()}
                onChange={(event) => setScheduledAt(event.target.value)}
                required
              />

              <label htmlFor="appointment-duration">
                Session Duration
              </label>

              <select
                id="appointment-duration"
                value={durationMinutes}
                onChange={(event) =>
                  setDurationMinutes(event.target.value)
                }
              >
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
                <option value="90">90 minutes</option>
                <option value="120">120 minutes</option>
              </select>

              {bookingError && (
                <p className="booking-error">{bookingError}</p>
              )}

              {bookingMessage && (
                <p className="booking-success">{bookingMessage}</p>
              )}

              <button
                type="submit"
                className="booking-submit-button"
                disabled={bookingLoading}
              >
                {bookingLoading ? "Booking..." : "Confirm Booking"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function GraduationCapIcon() {
  return (
    <div className="graduation-cap">
      <GraduationCap size={70} />
    </div>
  );
}

export default Dashboard;
