
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MessageCircle,
  Send,
  RefreshCw,
  UserRound,
  Trash2,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { connectSocket, getSocket } from "../services/socket";
import "./Chat.css";

function Chat() {
  const { user } = useAuth();
  const currentUserId = user?._id || user?.id;

  const [appointments, setAppointments] = useState([]);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");

  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [deletingAppointmentId, setDeletingAppointmentId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selectedAppointmentIdRef = useRef(null);
  const messageRequestRef = useRef(0);

  selectedAppointmentIdRef.current = selectedAppointment?._id || null;

  const getOtherPerson = useCallback(
    (appointment) => {
      return user?.role === "advisor"
        ? appointment.student
        : appointment.advisor;
    },
    [user?.role]
  );

  // Check whether the appointment's scheduled end time has passed.
  const isAppointmentExpired = (appointment) => {
    if (!appointment?.scheduledAt || !appointment?.durationMinutes) {
      return false;
    }

    const endTime =
      new Date(appointment.scheduledAt).getTime() +
      appointment.durationMinutes * 60 * 1000;

    return endTime <= Date.now();
  };

  // Fetch approved appointments visible in the Chat list only.
  const fetchAppointments = useCallback(async () => {
    try {
      setLoadingAppointments(true);
      setError("");

      const response = await api.get("/appointments/my?forChat=true");

      const approvedAppointments = (
        response.data.appointments || []
      ).filter((appointment) => appointment.status === "approved");

      setAppointments(approvedAppointments);

      setSelectedAppointment((current) => {
        if (
          current &&
          approvedAppointments.some(
            (item) => item._id === current._id
          )
        ) {
          return approvedAppointments.find(
            (item) => item._id === current._id
          );
        }

        return approvedAppointments[0] || null;
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your conversations."
      );
    } finally {
      setLoadingAppointments(false);
    }
  }, []);

  // Delete an expired conversation for the current user only.
  const handleDeleteExpiredAppointment = async (appointment) => {
    if (!isAppointmentExpired(appointment)) {
      setError("Only expired appointments can be deleted.");
      return;
    }

    const person = getOtherPerson(appointment);

    const confirmed = window.confirm(
      `Remove your expired conversation with ${
        person?.name || "this user"
      } from your Chat list?\n\nThe other user will still have access to the conversation.`
    );

    if (!confirmed) return;

    try {
      setDeletingAppointmentId(appointment._id);
      setError("");
      setNotice("");

      await api.delete(
        `/appointments/${appointment._id}/expired`
      );

      const remainingAppointments = appointments.filter(
        (item) => item._id !== appointment._id
      );

      setAppointments(remainingAppointments);

      setSelectedAppointment((current) => {
        if (current?._id === appointment._id) {
          return remainingAppointments[0] || null;
        }

        return current;
      });

      setNotice("Expired conversation removed from your Chat list.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete this conversation."
      );
    } finally {
      setDeletingAppointmentId(null);
    }
  };

  // Fetch messages for selected appointment.
  const fetchMessages = useCallback(async (appointmentId) => {
    if (!appointmentId) {
      setMessages([]);
      return;
    }

    const requestId = ++messageRequestRef.current;

    try {
      setLoadingMessages(true);
      setError("");

      const response = await api.get(`/messages/${appointmentId}`);

      if (
        requestId !== messageRequestRef.current ||
        String(selectedAppointmentIdRef.current) !== String(appointmentId)
      ) {
        return;
      }

      const fetchedMessages = response.data.messages || [];

      setMessages((currentMessages) => {
        const combined = [...fetchedMessages];

        currentMessages.forEach((message) => {
          if (!combined.some((item) => item._id === message._id)) {
            combined.push(message);
          }
        });

        return combined.sort(
          (a, b) =>
            new Date(a.createdAt).getTime() -
            new Date(b.createdAt).getTime()
        );
      });
    } catch (err) {
      if (requestId === messageRequestRef.current) {
        setError(
          err.response?.data?.message || "Unable to load messages."
        );
      }
    } finally {
      if (requestId === messageRequestRef.current) {
        setLoadingMessages(false);
      }
    }
  }, []);

  // Socket connection and incoming messages.
  useEffect(() => {
    const token = localStorage.getItem("token");
    const socket = connectSocket(token);

    if (!socket) {
      setError("Unable to connect to chat. Please log in again.");
      return;
    }

    const handleReceiveMessage = (payload) => {
      const message = payload?.message || payload;

      const appointmentId =
        payload?.appointmentId ||
        message?.appointment?._id ||
        message?.appointment;

      if (
        String(appointmentId) !==
        String(selectedAppointmentIdRef.current)
      ) {
        return;
      }

      if (!message?._id) return;

      setMessages((currentMessages) => {
        if (currentMessages.some((item) => item._id === message._id)) {
          return currentMessages;
        }

        return [...currentMessages, message];
      });
    };

    const handleChatError = (payload) => {
      setError(
        typeof payload === "string"
          ? payload
          : payload?.message || "Chat operation failed."
      );

      setSending(false);
    };

    socket.on("receive-message", handleReceiveMessage);
    socket.on("chat-error", handleChatError);

    return () => {
      socket.off("receive-message", handleReceiveMessage);
      socket.off("chat-error", handleChatError);
    };
  }, []);

  // Join and leave selected chat room.
  useEffect(() => {
    const appointmentId = selectedAppointment?._id;
    const socket = getSocket();

    if (!appointmentId || !socket) return;

    const joinChat = () => {
      socket.emit("join-chat", appointmentId);
    };

    socket.on("connect", joinChat);

    if (socket.connected) {
      joinChat();
    }

    return () => {
      socket.off("connect", joinChat);

      if (socket.connected) {
        socket.emit("leave-chat", appointmentId);
      }
    };
  }, [selectedAppointment?._id]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  useEffect(() => {
    if (selectedAppointment?._id) {
      fetchMessages(selectedAppointment._id);
    } else {
      messageRequestRef.current += 1;
      setMessages([]);
      setLoadingMessages(false);
    }
  }, [selectedAppointment?._id, fetchMessages]);

  const selectedPerson = useMemo(() => {
    if (!selectedAppointment) return null;
    return getOtherPerson(selectedAppointment);
  }, [selectedAppointment, getOtherPerson]);

  // Send message.
  const handleSendMessage = (event) => {
    event.preventDefault();

    const text = draft.trim();

    if (!text || !selectedAppointment || sending) return;

    const socket = getSocket();

    if (!socket?.connected) {
      setError("Chat is disconnected. Please reconnect and try again.");
      return;
    }

    setSending(true);
    setError("");

    socket.timeout(10000).emit(
      "send-message",
      {
        appointmentId: selectedAppointment._id,
        text,
      },
      (timeoutError, response) => {
        setSending(false);

        if (timeoutError) {
          setError("Message sending timed out. Please try again.");
          return;
        }

        if (!response?.success) {
          setError(response?.message || "Unable to send message.");
          return;
        }

        setDraft((current) => (current === text ? "" : current));
      }
    );
  };

  const formatMessageTime = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatAppointmentDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getInitials = (name) => {
    if (!name) return "GH";

    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <div className="chat-page">
      <header className="chat-page-header">
        <div>
          <span className="chat-eyebrow">
            GUIDANCEHUB MESSAGES
          </span>

          <h1>Chat</h1>

          <p>
            Continue conversations with your advisor or student.
          </p>
        </div>

        <button
          className="chat-refresh-button"
          onClick={fetchAppointments}
          type="button"
          disabled={loadingAppointments}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      {error && <div className="chat-error">{error}</div>}

      {notice && <div className="chat-success">{notice}</div>}

      <div className="chat-layout">
        <aside className="chat-conversations">
          <div className="chat-list-heading">
            <h2>Conversations</h2>
            <span>{appointments.length}</span>
          </div>

          {loadingAppointments ? (
            <p className="chat-empty-text">
              Loading appointments...
            </p>
          ) : appointments.length === 0 ? (
            <div className="chat-empty-list">
              <MessageCircle size={30} />
              <h3>No conversations yet</h3>
              <p>
                Chats become available after an appointment is approved.
              </p>
            </div>
          ) : (
            appointments.map((appointment) => {
              const person = getOtherPerson(appointment);
              const isSelected =
                selectedAppointment?._id === appointment._id;
              const expired = isAppointmentExpired(appointment);
              const deleting =
                deletingAppointmentId === appointment._id;

              return (
                <div
                  key={appointment._id}
                  className={`chat-conversation ${
                    isSelected ? "selected" : ""
                  }`}
                >
                  <button
                    type="button"
                    className="chat-conversation-select"
                    onClick={() => {
                      setError("");
                      setNotice("");
                      setSelectedAppointment(appointment);
                    }}
                  >
                    <div className="chat-avatar">
                      {getInitials(person?.name)}
                    </div>

                    <div className="chat-conversation-info">
                      <strong>
                        {person?.name || "Conversation"}
                      </strong>

                      <span>
                        {formatAppointmentDate(
                          appointment.scheduledAt
                        )}
                      </span>

                      <small>
                        {user?.role === "advisor"
                          ? "Student"
                          : "Advisor"}
                      </small>

                      {expired && (
                        <span className="chat-expired-label">
                          Expired
                        </span>
                      )}
                    </div>
                  </button>

                  {expired && (
                    <button
                      type="button"
                      className="chat-delete-button"
                      title="Delete expired conversation"
                      aria-label={`Delete conversation with ${
                        person?.name || "user"
                      }`}
                      disabled={deleting}
                      onClick={() =>
                        handleDeleteExpiredAppointment(appointment)
                      }
                    >
                      {deleting ? (
                        <RefreshCw size={16} className="chat-spinning" />
                      ) : (
                        <Trash2 size={16} />
                      )}

                      <span>
                        {deleting ? "Deleting" : "Delete"}
                      </span>
                    </button>
                  )}
                </div>
              );
            })
          )}
        </aside>

        <section className="chat-window">
          {selectedAppointment ? (
            <>
              <div className="chat-window-header">
                <div className="chat-avatar">
                  {getInitials(selectedPerson?.name)}
                </div>

                <div>
                  <h2>
                    {selectedPerson?.name || "GuidanceHub User"}
                  </h2>

                  <p>
                    {user?.role === "advisor" ? "Student" : "Advisor"}
                    {" · Appointment approved"}
                    {isAppointmentExpired(selectedAppointment) &&
                      " · Expired"}
                  </p>
                </div>

                <button
                  type="button"
                  className="chat-icon-button"
                  title="Reload messages"
                  onClick={() =>
                    fetchMessages(selectedAppointment._id)
                  }
                  disabled={loadingMessages}
                >
                  <RefreshCw size={17} />
                </button>
              </div>

              <div className="chat-message-list">
                {loadingMessages ? (
                  <p className="chat-empty-text">
                    Loading messages...
                  </p>
                ) : messages.length === 0 ? (
                  <div className="chat-no-messages">
                    <UserRound size={34} />
                    <h3>Start the conversation</h3>
                    <p>
                      Send a message to begin your guidance session.
                    </p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const senderId =
                      message.sender?._id ||
                      message.sender?.id ||
                      message.sender;

                    const isMine =
                      currentUserId &&
                      String(senderId) === String(currentUserId);

                    return (
                      <div
                        key={message._id}
                        className={`chat-message-row ${
                          isMine ? "mine" : "theirs"
                        }`}
                      >
                        <div className="chat-message-bubble">
                          <p>{message.text}</p>

                          <time>
                            {formatMessageTime(message.createdAt)}
                          </time>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <div className="chat-no-selection">
              <MessageCircle size={44} />

              <h2>
                {loadingAppointments
                  ? "Loading conversations..."
                  : "Select a conversation"}
              </h2>

              <p>
                {loadingAppointments
                  ? "Please wait while your conversations load."
                  : "Choose an approved appointment to start chatting."}
              </p>
            </div>
          )}

          {/* Composer remains mounted even when no conversation is selected */}
          <div className="chat-compose-wrapper">
            <form
              className="chat-compose"
              onSubmit={handleSendMessage}
            >
              <input
                type="text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={
                  selectedAppointment
                    ? "Write a message..."
                    : "Select a conversation first..."
                }
                maxLength={2000}
                aria-label="Write a message"
                disabled={!selectedAppointment}
              />

              <button
                type="submit"
                disabled={
                  !selectedAppointment ||
                  !draft.trim() ||
                  sending
                }
                aria-label="Send message"
              >
                <Send size={18} />
                {sending ? "Sending..." : "Send"}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Chat;
