import { useCallback, useEffect, useState } from "react";

import {
  Users,
  CalendarClock,
  CalendarCheck,
  Star,
  Clock,
  MessageSquare,
  ArrowUpRight,
  GraduationCap,
  CheckCircle,
  BookOpen,
  ClipboardList,
  XCircle,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

import "./AdvisorDashboard.css";

function AdvisorDashboard() {
  const { user } = useAuth();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  // Fetch advisor appointments
  const fetchAppointments = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/appointments/my");

      setAppointments(response.data.appointments || []);
    } catch (err) {
      console.error("Failed to fetch advisor appointments:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load appointments."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  // Accept or reject appointment
  const handleAppointmentStatus = async (appointmentId, status) => {
    try {
      setUpdatingId(appointmentId);
      setError("");
      setActionMessage("");

      const response = await api.patch(
        `/appointments/${appointmentId}/status`,
        { status }
      );

      // Update appointment in local state
      setAppointments((previous) =>
        previous.map((appointment) =>
          appointment._id === appointmentId
            ? {
                ...appointment,
                ...response.data.appointment,
                student: appointment.student,
                advisor: appointment.advisor,
              }
            : appointment
        )
      );

      setActionMessage(
        status === "approved"
          ? "Appointment accepted successfully."
          : "Appointment rejected successfully."
      );

    } catch (err) {
      console.error("Appointment status update failed:", err);

      setError(
        err.response?.data?.message ||
          "Unable to update appointment."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // Filter appointment categories
  const now = new Date();

  const pendingRequests = appointments.filter(
    (appointment) => appointment.status === "pending"
  );

  const upcomingSessions = appointments.filter(
    (appointment) =>
      appointment.status === "approved" &&
      new Date(appointment.scheduledAt) > now
  );

  const approvedAppointments = appointments.filter(
    (appointment) => appointment.status === "approved"
  );

  // Get unique students with approved appointments
  const studentMap = new Map();

  approvedAppointments.forEach((appointment) => {
    if (appointment.student?._id) {
      studentMap.set(
        appointment.student._id,
        appointment.student
      );
    }
  });

  const students = Array.from(studentMap.values());

  // Dashboard statistics
  const stats = [
    {
      title: "My Students",
      value: students.length,
      description: "Students with approved appointments",
      icon: Users,
    },
    {
      title: "Pending Requests",
      value: pendingRequests.length,
      description: "Waiting for your response",
      icon: CalendarClock,
    },
    {
      title: "Upcoming Sessions",
      value: upcomingSessions.length,
      description: "Confirmed mentoring sessions",
      icon: CalendarCheck,
    },
    {
      title: "Advisor Rating",
      value: "N/A",
      description: "Based on student feedback",
      icon: Star,
    },
  ];

  // Format date and time
  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Loading state
  if (loading) {
    return (
      <div className="advisor-dashboard advisor-loading">
        <RefreshCw className="spin" size={28} />
        <p>Loading advisor dashboard...</p>
      </div>
    );
  }

  return (
    <div className="advisor-dashboard">

      {/* Header */}
      <div className="advisor-header">
        <div>
          <span className="advisor-label">
            ADVISOR WORKSPACE
          </span>

          <h1>
            Welcome back, {user?.name || "Advisor"}!
          </h1>

          <p>
            Manage your students, appointment requests,
            and mentoring sessions.
          </p>
        </div>

        <div className="advisor-header-icon">
          <GraduationCap size={42} />
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="advisor-message error-message">
          {error}
        </div>
      )}

      {actionMessage && (
        <div className="advisor-message success-message">
          <CheckCircle size={18} />
          {actionMessage}
        </div>
      )}

      {/* Statistics */}
      <div className="advisor-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              className="advisor-stat-card"
              key={stat.title}
            >
              <div className="advisor-stat-top">
                <div className="advisor-stat-icon">
                  <Icon size={22} />
                </div>

                <ArrowUpRight
                  size={18}
                  className="advisor-stat-arrow"
                />
              </div>

              <h2>{stat.value}</h2>
              <h3>{stat.title}</h3>
              <p>{stat.description}</p>
            </div>
          );
        })}
      </div>

      {/* Main Dashboard Content */}
      <div className="advisor-main-grid">

        {/* Appointment Requests */}
        <section className="advisor-panel requests-panel">

          <div className="advisor-panel-heading">
            <div>
              <h2>Appointment Requests</h2>
              <p>
                Student requests requiring your attention.
              </p>
            </div>

            <CalendarClock size={23} />
          </div>

          {pendingRequests.length === 0 ? (
            <div className="advisor-empty-state">
              <div className="advisor-empty-icon">
                <ClipboardList size={30} />
              </div>

              <h3>No pending requests</h3>

              <p>
                New student appointment requests will
                appear here.
              </p>
            </div>
          ) : (
            <div className="advisor-appointment-list">

              {pendingRequests.map((appointment) => (
                <div
                  className="advisor-appointment-card"
                  key={appointment._id}
                >
                  <div className="appointment-student">
                    <div className="student-avatar">
                      {appointment.student?.name
                        ?.charAt(0)
                        .toUpperCase() || "S"}
                    </div>

                    <div>
                      <h3>
                        {appointment.student?.name ||
                          "Unknown Student"}
                      </h3>

                      <p>
                        {appointment.student?.email || ""}
                      </p>
                    </div>
                  </div>

                  <div className="appointment-info">
                    <p>
                      <CalendarCheck size={16} />
                      {formatDate(appointment.scheduledAt)}
                    </p>

                    <p>
                      <Clock size={16} />
                      {appointment.durationMinutes} minutes
                    </p>
                  </div>

                  {appointment.notes && (
                    <div className="appointment-notes">
                      <strong>Student Notes:</strong>
                      <p>{appointment.notes}</p>
                    </div>
                  )}

                  <div className="appointment-actions">

                    <button
                      className="accept-btn"
                      disabled={updatingId === appointment._id}
                      onClick={() =>
                        handleAppointmentStatus(
                          appointment._id,
                          "approved"
                        )
                      }
                    >
                      <CheckCircle size={16} />

                      {updatingId === appointment._id
                        ? "Updating..."
                        : "Accept"}
                    </button>

                    <button
                      className="reject-btn"
                      disabled={updatingId === appointment._id}
                      onClick={() =>
                        handleAppointmentStatus(
                          appointment._id,
                          "rejected"
                        )
                      }
                    >
                      <XCircle size={16} />
                      Reject
                    </button>

                  </div>
                </div>
              ))}

            </div>
          )}

        </section>

        {/* Upcoming Sessions */}
        <section className="advisor-panel">

          <div className="advisor-panel-heading">
            <div>
              <h2>Upcoming Sessions</h2>
              <p>Your confirmed mentoring meetings.</p>
            </div>

            <Clock size={23} />
          </div>

          {upcomingSessions.length === 0 ? (
            <div className="advisor-empty-state">
              <div className="advisor-empty-icon">
                <CalendarCheck size={30} />
              </div>

              <h3>No upcoming sessions</h3>

              <p>
                Accepted student appointments will
                appear here.
              </p>
            </div>
          ) : (
            <div className="advisor-appointment-list">

              {upcomingSessions.map((appointment) => (
                <div
                  className="advisor-session-card"
                  key={appointment._id}
                >
                  <div className="appointment-student">
                    <div className="student-avatar">
                      {appointment.student?.name
                        ?.charAt(0)
                        .toUpperCase() || "S"}
                    </div>

                    <div>
                      <h3>
                        {appointment.student?.name ||
                          "Unknown Student"}
                      </h3>

                      <p>
                        {appointment.student?.email || ""}
                      </p>
                    </div>
                  </div>

                  <div className="appointment-info">
                    <p>
                      <CalendarCheck size={16} />
                      {formatDate(appointment.scheduledAt)}
                    </p>

                    <p>
                      <Clock size={16} />
                      {appointment.durationMinutes} minutes
                    </p>
                  </div>

                  <span className="appointment-status approved">
                    Approved
                  </span>
                </div>
              ))}

            </div>
          )}

        </section>

      </div>

      {/* Student Management */}
      <section className="advisor-panel advisor-students-panel">

        <div className="advisor-panel-heading">
          <div>
            <h2>My Students</h2>
            <p>
              Students with approved mentoring appointments.
            </p>
          </div>

          <Users size={23} />
        </div>

        {students.length === 0 ? (
          <div className="advisor-empty-state">
            <div className="advisor-empty-icon">
              <GraduationCap size={30} />
            </div>

            <h3>Your mentoring list is empty</h3>

            <p>
              Students with approved appointments will
              appear here.
            </p>
          </div>
        ) : (
          <div className="advisor-student-list">

            {students.map((student) => (
              <div
                className="advisor-student-card"
                key={student._id}
              >
                <div className="student-avatar">
                  {student.name?.charAt(0).toUpperCase() || "S"}
                </div>

                <div>
                  <h3>{student.name}</h3>
                  <p>{student.email}</p>
                </div>

              </div>
            ))}

          </div>
        )}

      </section>

      {/* Advisor Activity */}
      <div className="advisor-bottom-grid">

        <section className="advisor-panel advisor-activity">

          <div className="advisor-panel-heading">
            <div>
              <h2>Mentoring Activity</h2>
              <p>Your current appointment activity.</p>
            </div>

            <BookOpen size={23} />
          </div>

          <div className="activity-items">

            <div className="activity-item">
              <CheckCircle size={20} />

              <div>
                <h3>Approved Appointments</h3>
                <p>Total approved appointments.</p>
              </div>

              <strong>{approvedAppointments.length}</strong>
            </div>

            <div className="activity-item">
              <MessageSquare size={20} />

              <div>
                <h3>Student Conversations</h3>
                <p>Messaging activity.</p>
              </div>

              <strong>—</strong>
            </div>

            <div className="activity-item">
              <Star size={20} />

              <div>
                <h3>Student Feedback</h3>
                <p>Feedback tracking not yet implemented.</p>
              </div>

              <strong>—</strong>
            </div>

          </div>

        </section>

        <section className="advisor-tip-panel">

          <div className="advisor-tip-icon">
            <GraduationCap size={28} />
          </div>

          <span>MENTORING TIP</span>

          <h2>
            Great mentors create great opportunities.
          </h2>

          <p>
            Help students identify their strengths,
            set realistic goals, and take meaningful
            steps towards their careers.
          </p>

        </section>

      </div>

    </div>
  );
}

export default AdvisorDashboard;