
import { useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import api from "../services/api";
import "./Notifications.css";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const response = await api.get("/notifications");
      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unreadCount || 0);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAsRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);

      setNotifications((prev) =>
        prev.map((item) =>
          item._id === id ? { ...item, isRead: true } : item
        )
      );

      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.patch("/notifications/read-all");

      setNotifications((prev) =>
        prev.map((item) => ({ ...item, isRead: true }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    }
  };

  return (
    <div className="notifications-page">
      <div className="notifications-page-header">
        <div>
          <h1>Notifications</h1>
          <p>Stay updated with your appointments and guidance.</p>
        </div>

        <button
          className="mark-all-button"
          onClick={markAllAsRead}
          disabled={unreadCount === 0}
        >
          <CheckCheck size={18} />
          Mark all as read
        </button>
      </div>

      <div className="notifications-page-list">
        {loading ? (
          <p className="notifications-message">Loading notifications...</p>
        ) : notifications.length === 0 ? (
          <div className="notifications-empty">
            <Bell size={35} />
            <h3>No notifications yet</h3>
            <p>You're all caught up!</p>
          </div>
        ) : (
          notifications.map((notification) => (
            <div
              key={notification._id}
              className={`notifications-page-item ${
                notification.isRead ? "read" : "unread"
              }`}
            >
              <div className="notifications-page-icon">
                <Bell size={19} />
              </div>

              <div className="notifications-page-content">
                <h3>{notification.title}</h3>
                <p>{notification.message}</p>
                <span>
                  {new Date(notification.createdAt).toLocaleString("en-IN")}
                </span>
              </div>

              {!notification.isRead && (
                <button
                  className="read-button"
                  onClick={() => markAsRead(notification._id)}
                >
                  Mark read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Notifications;
