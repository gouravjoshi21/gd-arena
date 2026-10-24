import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  CalendarCheck,
  Camera,
  CameraOff,
  Check,
  Clock3,
  Copy,
  CreditCard,
  Mic,
  MicOff,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { useAuth } from "@/lib/auth-context";
import { roomApi, type RoomDetails } from "@/lib/api";

interface PreJoinSetup {
  roomName?: string;
  topic?: string;
  durationMinutes?: number;
  participantStatus?: string;
  hostName?: string;
  level?: string;
  isHost?: boolean;
}

function readSetup(value: unknown): PreJoinSetup {
  if (typeof value !== "object" || value === null) return {};

  return {
    roomName:
      "roomName" in value && typeof value.roomName === "string"
        ? value.roomName
        : undefined,
    topic:
      "topic" in value && typeof value.topic === "string" ? value.topic : undefined,
    durationMinutes:
      "durationMinutes" in value &&
        typeof value.durationMinutes === "number" &&
        Number.isFinite(value.durationMinutes) &&
        value.durationMinutes > 0
        ? value.durationMinutes
        : undefined,
    participantStatus:
      "participantStatus" in value && typeof value.participantStatus === "string"
        ? value.participantStatus
        : undefined,
    hostName:
      "hostName" in value && typeof value.hostName === "string"
        ? value.hostName
        : undefined,
    level:
      "level" in value && typeof value.level === "string"
        ? value.level
        : undefined,
    isHost:
      "isHost" in value && typeof value.isHost === "boolean"
        ? value.isHost
        : undefined,
  };
}

export function PreJoinPage() {
  const { roomId = "" } = useParams<{ roomId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const setup = readSetup(location.state);
  const [remoteRoom, setRemoteRoom] = useState<RoomDetails | null>(null);

  useEffect(() => {
    if (!roomId) return;
    const token = localStorage.getItem("accessToken");
    if (token) {
      roomApi
        .get(roomId, token)
        .then((res) => {
          if (res.success && res.data?.room) {
            if (res.data.room.status === "COMPLETED") {
              navigate(`/room/${encodeURIComponent(roomId)}/results`, { replace: true });
              return;
            }
            setRemoteRoom(res.data.room);
          }
        })
        .catch(() => {
          // Fallback gracefully
        });
    }
  }, [roomId, navigate]);

  const activeTopic = setup.topic || remoteRoom?.topic || "Discussion Topic";
  const activeRoomName = setup.roomName || remoteRoom?.name || "Discussion Room";
  const activeHostName = setup.hostName || remoteRoom?.host?.name || "Host";
  const activeDuration = setup.durationMinutes || remoteRoom?.duration || 30;
  const isHost = remoteRoom
    ? Boolean(
        user &&
          (user.id === remoteRoom.hostId ||
            (remoteRoom.host?.id && user.id === remoteRoom.host.id) ||
            remoteRoom.myParticipant?.role === "HOST")
      )
    : Boolean(setup.isHost);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [microphoneEnabled, setMicrophoneEnabled] = useState(false);
  const [deviceError, setDeviceError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!cameraEnabled) return;

    let isCurrent = true;
    let stream: MediaStream | undefined;
    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then((cameraStream) => {
        if (!isCurrent) {
          cameraStream.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = cameraStream;
        if (videoRef.current) videoRef.current.srcObject = cameraStream;
        setDeviceError("");
      })
      .catch((error: unknown) => {
        setCameraEnabled(false);
        setDeviceError(
          error instanceof Error ? error.message : "Unable to access your camera."
        );
      });

    return () => {
      isCurrent = false;
      stream?.getTracks().forEach((track) => track.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [cameraEnabled]);

  useEffect(() => {
    if (!microphoneEnabled) return;

    let isCurrent = true;
    let stream: MediaStream | undefined;
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((audioStream) => {
        if (!isCurrent) {
          audioStream.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = audioStream;
        setDeviceError("");
      })
      .catch((error: unknown) => {
        setMicrophoneEnabled(false);
        setDeviceError(
          error instanceof Error ? error.message : "Unable to access your microphone."
        );
      });

    return () => {
      isCurrent = false;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [microphoneEnabled]);

  const handleCopyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      setCopied(true);
      setDeviceError("");
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      setDeviceError(
        error instanceof Error ? error.message : "Unable to copy the room code."
      );
    }
  };

  const handleJoin = async () => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      setDeviceError("Sign in to join this discussion room.");
      return;
    }

    if (remoteRoom?.status === "COMPLETED") {
      navigate(`/room/${encodeURIComponent(roomId)}/results`, { replace: true });
      return;
    }

    if (isHost) {
      // Host enters directly into the room
      navigate(`/room/${encodeURIComponent(roomId)}`, {
        state: {
          ...((location.state && typeof location.state === "object") ? location.state : {}),
          roomName: activeRoomName,
          topic: activeTopic,
          durationMinutes: activeDuration,
          participantStatus: "ACTIVE",
          hostName: activeHostName,
          level: setup.level || "Intermediate",
          isHost: true,
          cameraEnabled,
          microphoneEnabled,
        },
      });
      return;
    }

    // Participant path: check existing status or request to join
    let participantStatus = setup.participantStatus || remoteRoom?.myParticipant?.status;

    if (!participantStatus || participantStatus === "LEFT") {
      try {
        const joinResult = await roomApi.join(roomId, token);
        if (joinResult.success && joinResult.data?.participant) {
          participantStatus = joinResult.data.participant.status;
        } else {
          setDeviceError(joinResult.message || "Unable to join room. Please try again.");
          return;
        }
      } catch (err) {
        setDeviceError(err instanceof Error ? err.message : "Unable to join room.");
        return;
      }
    }

    if (participantStatus === "REMOVED") {
      setDeviceError("You were disqualified from this discussion room and cannot rejoin.");
      return;
    }

    if (participantStatus === "REJECTED") {
      setDeviceError("Your request to join this discussion was declined by the host.");
      return;
    }

    const forwardedState = {
      ...((location.state && typeof location.state === "object") ? location.state : {}),
      roomName: activeRoomName,
      topic: activeTopic,
      durationMinutes: activeDuration,
      participantStatus: participantStatus || "PENDING",
      hostName: activeHostName,
      level: setup.level || "Intermediate",
      isHost: false,
      cameraEnabled,
      microphoneEnabled,
    };

    if (participantStatus === "ACTIVE") {
      // Approved participant can enter directly
      navigate(`/room/${encodeURIComponent(roomId)}`, {
        state: forwardedState,
      });
    } else {
      // PENDING / WAITING participant MUST go to waiting room
      navigate(`/waiting-room/${encodeURIComponent(roomId)}`, {
        state: forwardedState,
      });
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-[#0b0a0e] bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat text-foreground selection:bg-indigo-500/30 selection:text-white">
      <Header />

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        {/* Eyebrow Badge */}
        <Badge
          variant="secondary"
          className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3.5 py-1 text-xs font-medium text-violet-200 backdrop-blur-md shadow-sm"
        >
          <Sparkles className="h-3.5 w-3.5 text-violet-400 animate-pulse" />
          <span>{isHost ? "Host Pre-Join & Device Check" : "Device & Audio Check"}</span>
        </Badge>

        <h1 className="text-center text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl max-w-2xl">
          {activeTopic}
        </h1>
        <p className="mt-2 text-center text-xs sm:text-sm text-zinc-400 max-w-md">
          {activeRoomName} &bull; Check your microphone and camera settings before stepping into the arena.
        </p>

        <section
          aria-label="Room preview"
          className="mt-8 sm:mt-10 w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-stretch"
        >
          {/* Left Column: Room Details */}
          <div className="flex flex-col justify-between h-full min-h-[360px] sm:min-h-[380px]">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-[#fafafa]">
                  {isHost ? "You are hosting this room" : "Ready to join?"}
                </h2>
                {isHost && (
                  <Badge variant="outline" className="border-violet-500/40 bg-violet-500/20 text-violet-300 text-xs">
                    Host
                  </Badge>
                )}
              </div>
              <p className="mt-1 text-xs sm:text-sm text-[#a1a1aa]">
                Hosted by: <span className="text-zinc-200 font-medium">{activeHostName}</span>
              </p>

              <div className="mt-6 space-y-4">
                {/* Duration */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-[#d4d4d8]">
                      <Clock3 className="size-4 text-[#d4d4d8]" />
                    </div>
                    <span className="text-sm font-medium text-[#e4e4e7]">Duration</span>
                  </div>
                  <Badge
                    variant="secondary"
                    className="bg-white/[0.08] text-[#d4d4d8] border-none px-3 py-1 text-xs font-medium"
                  >
                    {activeDuration} min
                  </Badge>
                </div>

                {/* Status */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-[#d4d4d8]">
                      <CalendarCheck className="size-4 text-[#d4d4d8]" />
                    </div>
                    <span className="text-sm font-medium text-[#e4e4e7]">Status</span>
                  </div>
                  <Badge
                    variant="outline"
                    className={`${
                      isHost
                        ? "border-violet-500/30 bg-violet-500/10 text-violet-400"
                        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    } px-3 py-1 text-xs font-medium`}
                  >
                    {isHost ? "Host Ready" : "Waiting"}
                  </Badge>
                </div>

                {/* Room Code */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-[#d4d4d8]">
                      <CreditCard className="size-4 text-[#d4d4d8]" />
                    </div>
                    <span className="text-sm font-medium text-[#e4e4e7]">Room Code</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-[#fafafa] tracking-wider">
                      {roomId || "AB12CD"}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyRoomCode}
                      aria-label={copied ? "Room code copied" : "Copy room code"}
                      className="flex size-8 items-center justify-center rounded-lg text-[#d4d4d8] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <Check className="size-4 text-emerald-400" />
                      ) : (
                        <Copy className="size-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {deviceError && (
              <p
                role="alert"
                className="mt-3 rounded-lg border border-red-500/20 bg-red-500/10 p-2.5 text-xs leading-5 text-red-300"
              >
                {deviceError}
              </p>
            )}

            <Button
              type="button"
              onClick={handleJoin}
              className="mt-7 h-11 w-full rounded-xl bg-[#fafafa] text-sm font-semibold text-[#18181b] hover:bg-white transition-all cursor-pointer shadow-none"
            >
              {isHost ? "Enter Discussion Room as Host" : "Join Room"}
            </Button>
          </div>

          {/* Right Column: Mic and Camera block (same height as left column) */}
          <div className="relative w-full h-full min-h-[360px] sm:min-h-[380px] flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-[#16151a] shadow-2xl p-6 sm:p-7">
            {/* Camera Preview */}
            {cameraEnabled ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                aria-label="Camera preview"
                className="absolute inset-0 size-full object-cover -scale-x-100"
              />
            ) : (
              <div className="flex flex-col items-center gap-3.5 text-zinc-400 select-none">
                <div className="flex size-16 items-center justify-center rounded-full bg-white/[0.06] border border-white/10">
                  <CameraOff className="size-7 text-zinc-300" />
                </div>
                <span className="text-sm font-medium text-zinc-200">Camera is off</span>
              </div>
            )}

            {/* Media Controls (Mic and Camera buttons with equal spacing on left, right, top, and bottom) */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 z-10">
              <Button
                type="button"
                size="icon"
                aria-label={microphoneEnabled ? "Turn microphone off" : "Turn microphone on"}
                aria-pressed={microphoneEnabled}
                onClick={() => setMicrophoneEnabled((enabled) => !enabled)}
                className={`size-12 rounded-full transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-md ${microphoneEnabled
                    ? "bg-emerald-600 text-white hover:bg-emerald-500"
                    : "bg-[#8b2222] text-white hover:bg-[#a02828]"
                  }`}
              >
                {microphoneEnabled ? (
                  <Mic className="size-5" />
                ) : (
                  <MicOff className="size-5" />
                )}
              </Button>

              <Button
                type="button"
                size="icon"
                aria-label={cameraEnabled ? "Turn camera off" : "Turn camera on"}
                aria-pressed={cameraEnabled}
                onClick={() => setCameraEnabled((enabled) => !enabled)}
                className={`size-12 rounded-full transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-md ${cameraEnabled
                    ? "bg-emerald-600 text-white hover:bg-emerald-500"
                    : "bg-[#8b2222] text-white hover:bg-[#a02828]"
                  }`}
              >
                {cameraEnabled ? (
                  <Camera className="size-5" />
                ) : (
                  <CameraOff className="size-5" />
                )}
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
