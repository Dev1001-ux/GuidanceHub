
import { useEffect, useState } from "react";
import { CalendarDays, Clock, UserRound, RefreshCw } from "lucide-react";
import api from "../services/api";
import "./MyAppointments.css";

function MyAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAppointments = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/appointments/my");
      setAppointments(response.data.appointments || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load appointments."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const formatTime = (date, duration) => {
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

  const sortedAppointments = [...appointments].sort(
    (a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt)
  );

  return (
    <div className="my-appointments-page">
      <div className="appointments-heading">
        <div>
          <span className="appointments-eyebrow">YOUR SCHEDULE</span>
          <h1>My Appointments</h1>
          <p>Keep track of your mentorship sessions.</p>
        </div>

        <button
          className="appointments-refresh-button"
          onClick={fetchAppointments}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="appointments-state">
          Loading your appointments...
        </div>
      ) : error ? (
        <div className="appointments-state appointments-error">
          <p>{error}</p>
          <button onClick={fetchAppointments}>Try Again</button>
        </div>
      ) : sortedAppointments.length === 0 ? (
        <div className="appointments-state">
          <CalendarDays size={42} />
          <h2>No appointments yet</h2>
          <p>Book a session with an advisor to see it here.</p>
        </div>
      ) : (
        <div className="appointments-list">
          {sortedAppointments.map((appointment) => (
            <article
              className="my-appointment-card"
              key={appointment._id}
            >
              <div className="my-appointment-date">
                <CalendarDays size={22} />
                <span>{formatDate(appointment.scheduledAt)}</span>
              </div>

              <div className="my-appointment-main">
                <h2>Academic Guidance Session</h2>

                <div className="my-appointment-detail">
                  <UserRound size={16} />
                  <span>
                    {appointment.advisor?.name || "Advisor"}
                  </span>
                </div>

                <div className="my-appointment-detail">
                  <Clock size={16} />
                  <span>
                    {formatTime(
                      appointment.scheduledAt,
                      appointment.durationMinutes
                    )}
                  </span>
                </div>

                <p className="appointment-duration">
                  Duration: {appointment.durationMinutes} minutes
                </p>
              </div>

              <span
                className={`my-appointment-status ${appointment.status}`}
              >
                {appointment.status}
              </span>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyAppointments;
