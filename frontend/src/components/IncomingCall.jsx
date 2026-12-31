
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Phone, PhoneOff, Video } from "lucide-react";

import { connectSocket } from "../services/socket";
import "./IncomingCall.css";

function IncomingCall() {
  const navigate = useNavigate();

  const [incomingCall, setIncomingCall] = useState(null);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState("");

  const acceptedInviteRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) return;

    const socket = connectSocket(token);

    if (!socket) return;

    // Receive incoming invitation
    const handleIncomingCall = (call) => {
      setIncomingCall(call);
      setAccepting(false);
      setError("");
      acceptedInviteRef.current = null;
    };

    // Both participants receive this after acceptance
    const handleCallAccepted = (data) => {
      if (!data?.appointmentId) return;

      acceptedInviteRef.current = null;

      setIncomingCall(null);
      setAccepting(false);
      setError("");

      navigate("/video-calls", {
        state: {
          incomingCall: {
            appointmentId: data.appointmentId,
            inviteId: data.inviteId,
          },
        },
      });
    };

    // Caller receives rejection or timeout
    const handleCallRejected = (data) => {
      setIncomingCall((current) =>
        current?.inviteId === data?.inviteId ? null : current
      );

      if (acceptedInviteRef.current === data?.inviteId) {
        acceptedInviteRef.current = null;
        setAccepting(false);
      }

      setError(
        data?.reason ||
          "The video call invitation was declined."
      );
    };

    // Receiver or caller receives cancellation/expiration
    const handleCallInviteCancelled = (data) => {
      setIncomingCall((current) =>
        current?.inviteId === data?.inviteId ? null : current
      );

      if (acceptedInviteRef.current === data?.inviteId) {
        acceptedInviteRef.current = null;
        setAccepting(false);
      }

      setError(
        data?.reason || "Call invitation was cancelled."
      );
    };

    // General call errors
    const handleCallError = (data) => {
      const message =
        typeof data === "string"
          ? data
          : data?.message ||
            "Something went wrong with the call.";

      acceptedInviteRef.current = null;
      setAccepting(false);
      setError(message);
    };

    socket.on("incoming-call", handleIncomingCall);
    socket.on("call-accepted", handleCallAccepted);
    socket.on("call-rejected", handleCallRejected);
    socket.on(
      "call-invite-cancelled",
      handleCallInviteCancelled
    );
    socket.on("call-error", handleCallError);

    return () => {
      socket.off("incoming-call", handleIncomingCall);
      socket.off("call-accepted", handleCallAccepted);
      socket.off("call-rejected", handleCallRejected);
      socket.off(
        "call-invite-cancelled",
        handleCallInviteCancelled
      );
      socket.off("call-error", handleCallError);
    };
  }, [navigate]);

  // Accept incoming invitation
  const acceptCall = () => {
    if (!incomingCall || accepting) return;

    const token = localStorage.getItem("token");
    const socket = connectSocket(token);

    if (!socket) {
      setError("Unable to connect to the call server.");
      return;
    }

    acceptedInviteRef.current = incomingCall.inviteId;

    setAccepting(true);
    setError("");

    socket.emit("accept-call", {
      inviteId: incomingCall.inviteId,
    });
  };

  // Reject incoming invitation
  const rejectCall = () => {
    if (!incomingCall) return;

    const token = localStorage.getItem("token");
    const socket = connectSocket(token);

    if (socket) {
      socket.emit("reject-call", {
        inviteId: incomingCall.inviteId,
      });
    }

    setIncomingCall(null);
    setAccepting(false);
    acceptedInviteRef.current = null;
  };

  return (
    <>
      {incomingCall && (
        <div className="incoming-call-overlay">
          <div className="incoming-call-popup">
            <div className="incoming-call-icon">
              <Video size={30} />
            </div>

            <p className="incoming-call-label">
              INCOMING VIDEO CALL
            </p>

            <h3>
              {incomingCall.callerName || "Someone"} is calling
            </h3>

            <p className="incoming-call-description">
              You have an incoming video call on GuidanceHub.
            </p>

            {accepting ? (
              <p className="incoming-call-description">
                Accepting call. Please wait...
              </p>
            ) : (
              <div className="incoming-call-actions">
                <button
                  className="incoming-reject-button"
                  onClick={rejectCall}
                  type="button"
                >
                  <PhoneOff size={19} />
                  Reject
                </button>

                <button
                  className="incoming-accept-button"
                  onClick={acceptCall}
                  type="button"
                >
                  <Phone size={19} />
                  Accept
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="incoming-call-error">
          <span>{error}</span>

          <button
            onClick={() => setError("")}
            type="button"
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}

export default IncomingCall;
