
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import {
  connectSocket,
  getSocket,
} from "../services/socket";

import "./VideoCalls.css";

function VideoCalls() {
  const { user } = useAuth();
  const location = useLocation();

  const [appointments, setAppointments] = useState([]);
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  const [callActive, setCallActive] = useState(false);
  const [callPending, setCallPending] = useState(false);

  const [status, setStatus] = useState(
    "Choose an approved appointment"
  );

  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [error, setError] = useState("");

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const socketRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const roomRef = useRef(null);

  const pendingCandidatesRef = useRef([]);
  const startingRoomRef = useRef(null);
  const callPendingRef = useRef(false);
  const pendingInviteRef = useRef(null);

  const getOtherPerson = useCallback(
    (appointment) => {
      return user?.role === "advisor"
        ? appointment.student
        : appointment.advisor;
    },
    [user?.role]
  );

  // Load approved appointments
  useEffect(() => {
    const loadAppointments = async () => {
      try {
        setError("");

        const response = await api.get("/appointments/my");

        const approved = (
          response.data.appointments || []
        ).filter(
          (appointment) => appointment.status === "approved"
        );

        setAppointments(approved);
        setSelectedAppointment(approved[0] || null);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Could not load appointments."
        );
      }
    };

    loadAppointments();
  }, []);

  // Get the shared authenticated socket
  const getAuthenticatedSocket = useCallback(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error("You are not logged in.");
    }

    const socket = getSocket() || connectSocket(token);

    if (!socket) {
      throw new Error("Unable to connect to the call server.");
    }

    socketRef.current = socket;

    return socket;
  }, []);

  // End the active WebRTC call
  const closeCall = useCallback((notify = true) => {
    const socket = socketRef.current;

    if (notify && socket && roomRef.current) {
      socket.emit("leave-call", {
        roomId: roomRef.current,
      });
    }

    peerRef.current?.close();
    peerRef.current = null;

    if (localStreamRef.current) {
      localStreamRef.current
        .getTracks()
        .forEach((track) => track.stop());
    }

    localStreamRef.current = null;
    pendingCandidatesRef.current = [];

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }

    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    roomRef.current = null;
    startingRoomRef.current = null;

    setCallActive(false);
    setMicOn(true);
    setCameraOn(true);
    setStatus("Call ended");
  }, []);

  // Flush queued ICE candidates
  const flushPendingCandidates = async (peer) => {
    const candidates = pendingCandidatesRef.current;

    pendingCandidatesRef.current = [];

    for (const candidate of candidates) {
      try {
        await peer.addIceCandidate(
          new RTCIceCandidate(candidate)
        );
      } catch (err) {
        console.error(
          "Unable to add queued ICE candidate:",
          err
        );
      }
    }
  };

  // Start WebRTC after invitation acceptance
  const startWebRTC = useCallback(
    async (appointmentId) => {
      if (!appointmentId) return;

      // Prevent duplicate startup
      if (
        startingRoomRef.current === appointmentId ||
        roomRef.current === appointmentId
      ) {
        return;
      }

      startingRoomRef.current = appointmentId;

      try {
        setError("");
        setCallPending(false);
        callPendingRef.current = false;
        pendingInviteRef.current = null;

        setStatus("Requesting camera and microphone...");

        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            "Camera and microphone access is unavailable. Use localhost or HTTPS."
          );
        }

        const socket = getAuthenticatedSocket();

        if (!socket.connected) {
          await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
              socket.off("connect", handleConnect);
              socket.off("connect_error", handleError);

              reject(
                new Error("Unable to connect to the call server.")
              );
            }, 10000);

            const handleConnect = () => {
              clearTimeout(timeout);
              socket.off("connect_error", handleError);
              resolve();
            };

            const handleError = (err) => {
              clearTimeout(timeout);
              socket.off("connect", handleConnect);
              reject(err);
            };

            socket.once("connect", handleConnect);
            socket.once("connect_error", handleError);

            if (!socket.active) {
              socket.connect();
            }
          });
        }

        const stream =
          await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
          });

        localStreamRef.current = stream;

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        const roomId = appointmentId;

        roomRef.current = roomId;

        const peer = new RTCPeerConnection({
          iceServers: [
            {
              urls: "stun:stun.l.google.com:19302",
            },
          ],
        });

        peerRef.current = peer;

        // Add local media tracks
        stream.getTracks().forEach((track) => {
          peer.addTrack(track, stream);
        });

        // Display remote stream
        peer.ontrack = (event) => {
          if (
            remoteVideoRef.current &&
            event.streams[0]
          ) {
            remoteVideoRef.current.srcObject =
              event.streams[0];
          }
        };

        // Send ICE candidates
        peer.onicecandidate = (event) => {
          if (event.candidate) {
            socket.emit("ice-candidate", {
              roomId,
              candidate: event.candidate,
            });
          }
        };

        peer.onconnectionstatechange = () => {
          const connectionState = peer.connectionState;

          if (connectionState === "connected") {
            setStatus("Call connected");
          } else if (connectionState === "connecting") {
            setStatus("Connecting...");
          } else if (connectionState === "disconnected") {
            setStatus("Connection interrupted");
          } else if (connectionState === "failed") {
            setStatus(
              "Connection failed. Try reconnecting."
            );
          }
        };

        // Join video call room
        socket.emit("join-call", {
          roomId,
        });

        setStatus("Joining video call...");
      } catch (err) {
        console.error("WebRTC startup error:", err);

        setError(
          err.message ||
            "Could not start the video call."
        );

        closeCall(false);
      }
    },
    [closeCall, getAuthenticatedSocket]
  );

  // Listen for video-call and invitation events
  useEffect(() => {
    let socket;

    try {
      socket = getAuthenticatedSocket();
    } catch (err) {
      setError(err.message);
      return;
    }

    // Server confirms invitation creation
    const handleCallInviteSent = ({ inviteId } = {}) => {
      if (!inviteId || !callPendingRef.current) return;

      pendingInviteRef.current = inviteId;

      setStatus(
        "Waiting for the other participant to accept..."
      );
    };

    // Invitation cancelled or expired
    const handleCallInviteCancelled = (data) => {
      if (
        data?.inviteId &&
        pendingInviteRef.current !== data.inviteId
      ) {
        return;
      }

      pendingInviteRef.current = null;
      callPendingRef.current = false;

      setCallPending(false);

      setStatus("Call invitation cancelled or expired");

      setError(data?.reason || "");
    };

    // Invitation accepted
    const handleCallAccepted = ({ appointmentId }) => {
      if (!appointmentId) return;

      if (callPendingRef.current) {
        pendingInviteRef.current = null;

        setStatus("Call accepted. Starting video...");

        startWebRTC(appointmentId);
      }
    };

    // Invitation rejected or timed out
    const handleCallRejected = (data) => {
      pendingInviteRef.current = null;
      callPendingRef.current = false;

      setCallPending(false);

      setStatus("Call invitation declined or expired");

      if (data?.reason) {
        setError(data.reason);
      }
    };

    const handleCallError = (data) => {
      const message =
        typeof data === "string"
          ? data
          : data?.message || "Unable to complete the call.";

      setError(message);

      pendingInviteRef.current = null;
      callPendingRef.current = false;

      setCallPending(false);

      setStatus("Unable to start call");
    };

    const handleCallJoined = () => {
      setCallActive(true);
      setStatus("Waiting for the other participant...");
    };

    const handleUserJoined = async () => {
      const peer = peerRef.current;

      if (!peer || peer.signalingState !== "stable") {
        return;
      }

      try {
        const offer = await peer.createOffer();

        await peer.setLocalDescription(offer);

        socket.emit("webrtc-offer", {
          roomId: roomRef.current,
          offer,
        });

        setStatus("Calling...");
      } catch (err) {
        console.error("Unable to create offer:", err);
        setError("Unable to start call negotiation.");
      }
    };

    const handleOffer = async ({ offer }) => {
      const peer = peerRef.current;

      if (!peer) return;

      try {
        if (peer.signalingState !== "stable") return;

        await peer.setRemoteDescription(
          new RTCSessionDescription(offer)
        );

        await flushPendingCandidates(peer);

        const answer = await peer.createAnswer();

        await peer.setLocalDescription(answer);

        socket.emit("webrtc-answer", {
          roomId: roomRef.current,
          answer,
        });

        setStatus("Connecting...");
      } catch (err) {
        console.error("Unable to process offer:", err);
        setError("Unable to process the call offer.");
      }
    };

    const handleAnswer = async ({ answer }) => {
      const peer = peerRef.current;

      if (!peer) return;

      try {
        if (peer.signalingState === "have-local-offer") {
          await peer.setRemoteDescription(
            new RTCSessionDescription(answer)
          );

          await flushPendingCandidates(peer);

          setStatus("Connecting...");
        }
      } catch (err) {
        console.error("Unable to process answer:", err);
        setError("Unable to process the call answer.");
      }
    };

    const handleIceCandidate = async ({ candidate }) => {
      const peer = peerRef.current;

      if (!peer || !candidate) return;

      try {
        if (peer.remoteDescription) {
          await peer.addIceCandidate(
            new RTCIceCandidate(candidate)
          );
        } else {
          pendingCandidatesRef.current.push(candidate);
        }
      } catch (err) {
        console.error("ICE candidate error:", err);
      }
    };

    const handleUserLeft = () => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = null;
      }

      setStatus("The other participant left the call");
    };

    const handleConnectError = (err) => {
      setError(
        err.message || "Unable to connect to the call server."
      );
    };

    socket.on("call-invite-sent", handleCallInviteSent);
    socket.on("call-invite-cancelled", handleCallInviteCancelled);
    socket.on("call-accepted", handleCallAccepted);
    socket.on("call-rejected", handleCallRejected);
    socket.on("call-error", handleCallError);
    socket.on("call-joined", handleCallJoined);
    socket.on("user-joined", handleUserJoined);
    socket.on("webrtc-offer", handleOffer);
    socket.on("webrtc-answer", handleAnswer);
    socket.on("ice-candidate", handleIceCandidate);
    socket.on("user-left", handleUserLeft);
    socket.on("connect_error", handleConnectError);

    return () => {
      socket.off("call-invite-sent", handleCallInviteSent);
      socket.off("call-invite-cancelled", handleCallInviteCancelled);
      socket.off("call-accepted", handleCallAccepted);
      socket.off("call-rejected", handleCallRejected);
      socket.off("call-error", handleCallError);
      socket.off("call-joined", handleCallJoined);
      socket.off("user-joined", handleUserJoined);
      socket.off("webrtc-offer", handleOffer);
      socket.off("webrtc-answer", handleAnswer);
      socket.off("ice-candidate", handleIceCandidate);
      socket.off("user-left", handleUserLeft);
      socket.off("connect_error", handleConnectError);
    };
  }, [getAuthenticatedSocket, startWebRTC]);

  // Start WebRTC automatically for receiver
  useEffect(() => {
    const incomingCall = location.state?.incomingCall;

    if (!incomingCall?.appointmentId) return;

    const appointment = appointments.find(
      (item) => item._id === incomingCall.appointmentId
    );

    if (appointment) {
      setSelectedAppointment(appointment);
    }

    startWebRTC(incomingCall.appointmentId);
  }, [location.state, appointments, startWebRTC]);

  // Clean up when leaving page
  useEffect(() => {
    return () => {
      closeCall(true);
    };
  }, [closeCall]);

  // Send invitation
  const startCall = () => {
    if (!selectedAppointment || callActive || callPending) {
      return;
    }

    try {
      setError("");

      const socket = getAuthenticatedSocket();

      if (!socket.connected) {
        setError(
          "Connecting to the call server. Please try again."
        );
        return;
      }

      pendingInviteRef.current = null;
      callPendingRef.current = true;

      setCallPending(true);

      setStatus("Sending call invitation...");

      socket.emit("call-invite", {
        appointmentId: selectedAppointment._id,
      });
    } catch (err) {
      setError(err.message);
      setCallPending(false);
      callPendingRef.current = false;
    }
  };

  // Cancel outgoing invitation
  const cancelInvitation = () => {
    const socket = socketRef.current;
    const inviteId = pendingInviteRef.current;

    if (!socket || !inviteId) {
      setError("Invitation is still being created. Please wait.");
      return;
    }

    socket.emit("cancel-call-invite", {
      inviteId,
    });

    pendingInviteRef.current = null;
    callPendingRef.current = false;

    setCallPending(false);
    setStatus("Call invitation cancelled");
    setError("");
  };

  // Toggle microphone
  const toggleMic = () => {
    const track =
      localStreamRef.current?.getAudioTracks()[0];

    if (track) {
      track.enabled = !track.enabled;
      setMicOn(track.enabled);
    }
  };

  // Toggle camera
  const toggleCamera = () => {
    const track =
      localStreamRef.current?.getVideoTracks()[0];

    if (track) {
      track.enabled = !track.enabled;
      setCameraOn(track.enabled);
    }
  };

  return (
    <div className="video-calls-page">
      <header className="video-calls-header">
        <div>
          <span className="video-calls-eyebrow">
            GUIDANCEHUB · VIDEO
          </span>

          <h1>Video Calls</h1>

          <p>
            Meet with your advisor or student face-to-face.
          </p>
        </div>
      </header>

      {error && (
        <div className="video-call-error">
          {error}
        </div>
      )}

      <div className="video-call-layout">
        <aside className="video-appointment-list">
          <h2>Approved appointments</h2>

          {appointments.length === 0 ? (
            <p>No approved appointments available.</p>
          ) : (
            appointments.map((appointment) => {
              const person = getOtherPerson(appointment);

              return (
                <button
                  key={appointment._id}
                  className={`video-appointment ${
                    selectedAppointment?._id === appointment._id
                      ? "selected"
                      : ""
                  }`}
                  onClick={() => {
                    if (!callActive && !callPending) {
                      setSelectedAppointment(appointment);
                      setError("");
                    }
                  }}
                  type="button"
                >
                  <strong>
                    {person?.name || "Participant"}
                  </strong>

                  <span>
                    {new Date(
                      appointment.scheduledAt
                    ).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </button>
              );
            })
          )}
        </aside>

        <section className="video-call-room">
          <div className="video-call-status">
            {status}
          </div>

          <div className="video-call-videos">
            <div className="video-screen remote">
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
              />

              <span>Other participant</span>
            </div>

            <div className="video-screen local">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
              />

              <span>You</span>
            </div>
          </div>

          {!callActive && !callPending ? (
            <button
              className="start-video-call"
              onClick={startCall}
              disabled={!selectedAppointment}
              type="button"
            >
              <Video size={18} />
              Start Call
            </button>
          ) : callPending ? (
            <button
              className="start-video-call"
              onClick={cancelInvitation}
              disabled={!pendingInviteRef.current}
              type="button"
            >
              <PhoneOff size={18} />
              Cancel Invitation
            </button>
          ) : (
            <div className="video-call-controls">
              <button
                onClick={toggleMic}
                title={
                  micOn
                    ? "Mute microphone"
                    : "Enable microphone"
                }
                type="button"
              >
                {micOn ? <Mic /> : <MicOff />}
              </button>

              <button
                onClick={toggleCamera}
                title={
                  cameraOn
                    ? "Turn camera off"
                    : "Turn camera on"
                }
                type="button"
              >
                {cameraOn ? <Video /> : <VideoOff />}
              </button>

              <button
                className="end-call-button"
                onClick={() => closeCall(true)}
                title="Leave call"
                type="button"
              >
                <PhoneOff />
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default VideoCalls;
