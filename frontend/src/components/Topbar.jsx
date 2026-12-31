
import { useEffect, useState } from "react";
import {
  Bell,
  ChevronDown,
  CheckCheck,
} from "lucide-react";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

import api from "../services/api";
import "./Topbar.css";

function Topbar() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { user } = useAuth();

  const role = user?.role?.toLowerCase();

  const displayName =
    user?.fullName || user?.name || user?.username || "User";

  const avatarLetter = displayName.charAt(0).toUpperCase();

  const roleLabel =
    role === "advisor" ? "Advisor" : "Student";

  const fetchNotifications = async () => {
    try {
      const response = await api.get("/notifications");

      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unreadCount || 0);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  };

  useEffect(() => {
    fetchNotifications();

    const interval = setInterval(fetchNotifications, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleNotificationClick = async (notification) => {
    if (notification.isRead) return;

    try {
      await api.patch(`/notifications/${notification._id}/read`);

      setNotifications((prev) =>
        prev.map((item) =>
          item._id === notification._id
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;

    setLoading(true);

    try {
      await api.patch("/notifications/read-all");

      setNotifications((prev) =>
        prev.map((item) => ({ ...item, isRead: true }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <span className="topbar-greeting">
          Welcome back, {displayName}!
        </span>

        <span className="topbar-subtitle">
          {role === "advisor"
            ? "Manage your students and mentoring activities."
            : "Here's your academic progress today."}
        </span>
      </div>

      <div className="topbar-right">
        <div className="notification-wrapper">
          <button
            className="topbar-notification"
            onClick={() => setShowNotifications((prev) => !prev)}
            aria-label="Open notifications"
          >
            <Bell size={21} />

            {unreadCount > 0 && (
              <span className="topbar-notification-dot">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="notification-dropdown">
              <div className="notification-header">
                <div>
                  <h3>Notifications</h3>
                  <span>{unreadCount} unread</span>
                </div>

                <button
                  className="mark-all-read"
                  onClick={handleMarkAllRead}
                  disabled={loading || unreadCount === 0}
                  title="Mark all as read"
                >
                  <CheckCheck size={17} />
                </button>
              </div>

              <div className="notification-list">
                {notifications.length === 0 ? (
                  <div className="notification-empty">
                    <Bell size={25} />
                    <p>No notifications yet</p>
                  </div>
                ) : (
                  notifications.map((notification) => (
                    <button
                      key={notification._id}
                      className={`notification-item ${
                        notification.isRead ? "read" : "unread"
                      }`}
                      onClick={() =>
                        handleNotificationClick(notification)
                      }
                    >
                      <div className="notification-item-content">
                        <strong>{notification.title}</strong>
                        <p>{notification.message}</p>

                        <span className="notification-time">
                          {formatDate(notification.createdAt)}
                        </span>
                      </div>

                      {!notification.isRead && (
                        <span className="notification-unread-indicator" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Clickable Profile Section */}
        <button
          className="topbar-user"
          onClick={() => navigate("/profile")}
          title="View Profile"
          type="button"
        >
          <div className="user-avatar">
            {avatarLetter}
          </div>

          <span>{roleLabel}</span>

          <ChevronDown size={16} />
        </button>
      </div>
    </header>
  );
}

export default Topbar;
