import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Clock3,
  Info,
  LoaderCircle,
  LogOut,
  Mic,
  MicOff,
  Users,
  Volume2,
  Wifi,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import logo from "@/assets/logo.svg";
import waitingImage from "@/assets/images/waiting.png";
import { useAuth } from "@/lib/auth-context";
import { roomApi, type RoomDetails } from "@/lib/api";
import { playDeclinedSound, playJoinSound } from "@/lib/sound-effects";
import { getInitials } from "@/components/room/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface WaitingRoomState {
  roomName?: string;
  topic?: string;
  durationMinutes?: number;
  participantStatus?: string;
  hostName?: string;
  level?: string;
  cameraEnabled?: boolean;
  microphoneEnabled?: boolean;
}

function readWaitingRoomState(value: unknown): WaitingRoomState {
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
    cameraEnabled:
      "cameraEnabled" in value && typeof value.cameraEnabled === "boolean"
        ? value.cameraEnabled
        : undefined,
    microphoneEnabled:
      "microphoneEnabled" in value && typeof value.microphoneEnabled === "boolean"
        ? value.microphoneEnabled
        : undefined,
  };
}

const BEFORE_YOU_JOIN_GUIDELINES = [
  {
    icon: Wifi,
    text: "Ensure you have a stable internet connection for the best experience.",
  },
  {
    icon: Mic,
    text: "Keep your microphone muted until it's your turn to speak.",
  },
  {
    icon: Volume2,
    text: "Ensure your surroundings are quiet to minimize background noise.",
  },
  {
    icon: Users,
    text: "Be respectful and allow everyone an opportunity to share their views.",
  },
];

export function WaitingRoomPage() {
  const { roomId = "" } = useParams<{ roomId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const room = readWaitingRoomState(location.state);

  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraEnabled, setCameraEnabled] = useState(room.cameraEnabled ?? false);
  const [microphoneEnabled, setMicrophoneEnabled] = useState(room.microphoneEnabled ?? false);
  const [, setCameraError] = useState("");
  const [isInfoDialogOpen, setIsInfoDialogOpen] = useState(false);
  const [roomDetails, setRoomDetails] = useState<RoomDetails | null>(null);
  const [isDeclined, setIsDeclined] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasPlayedDeclinedSound = useRef(false);
  const isJoiningRef = useRef(false);

  const guestName =
    user?.name ||
    localStorage.getItem("gd_arena_guest_name") ||
    "Participant";

  const topicName = roomDetails?.topic || room.topic || "Group Discussion";
  const hostName = roomDetails?.host?.name || room.hostName || "Host";
  const durationMinutes = roomDetails?.duration || room.durationMinutes || 30;

  // Turn off devices if declined
  useEffect(() => {
    if (isDeclined) {
      setCameraEnabled(false);
      setMicrophoneEnabled(false);
    }
  }, [isDeclined]);

  // Camera stream lifecycle
  useEffect(() => {
    if (!cameraEnabled) return;

    let isCurrent = true;
    let stream: MediaStream | undefined;
    const videoEl = videoRef.current;

    if (!navigator.mediaDevices?.getUserMedia) {
      return;
    }

    navigator.mediaDevices
      .getUserMedia({ video: true })
      .then((cameraStream) => {
        if (!isCurrent) {
          cameraStream.getTracks().forEach((track) => track.stop());
          return;
        }

        stream = cameraStream;
        if (videoEl) videoEl.srcObject = cameraStream;
        setCameraError("");
      })
      .catch((error: unknown) => {
        setCameraEnabled(false);
        setCameraError(
          error instanceof Error ? error.message : "Unable to access your camera."
        );
      });

    return () => {
      isCurrent = false;
      stream?.getTracks().forEach((track) => track.stop());
      if (videoEl) videoEl.srcObject = null;
    };
  }, [cameraEnabled]);

  // Microphone stream lifecycle
  useEffect(() => {
    if (!microphoneEnabled) return;

    let isCurrent = true;
    let stream: MediaStream | undefined;

    if (!navigator.mediaDevices?.getUserMedia) {
      return;
    }

    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((audioStream) => {
        if (!isCurrent) {
          audioStream.getTracks().forEach((track) => track.stop());
          return;
        }

        stream = audioStream;
        setCameraError("");
      })
      .catch((error: unknown) => {
        setMicrophoneEnabled(false);
        setCameraError(
          error instanceof Error ? error.message : "Unable to access your microphone."
        );
      });

    return () => {
      isCurrent = false;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [microphoneEnabled]);

  // Auto-join poll: check if participant has been approved or declined by host
  // If the user entered waiting room directly without joining, auto-request to join.
  useEffect(() => {
    if (!roomId || isDeclined) return;
    const token = localStorage.getItem("accessToken");
    if (!token) {
      navigate(`/login?redirect=${encodeURIComponent(`/waiting-room/${roomId}`)}`, { replace: true });
      return;
    }

    let isSubscribed = true;

    const checkApproval = async () => {
      try {
        const res = await roomApi.get(roomId, token);
        if (!isSubscribed) return;

        if (!res.success || !res.data?.room) {
          setErrorMessage(res.message || "Discussion room not found.");
          return;
        }

        const roomData = res.data.room;
        setRoomDetails(roomData);

        if (roomData.status === "COMPLETED") {
          navigate(`/room/${encodeURIComponent(roomId)}/results`, { replace: true });
          return;
        }

        if (roomData.status === "CANCELED") {
          setErrorMessage("This discussion room was canceled by the host.");
          return;
        }

        const isUserHost = Boolean(
          user &&
            (user.id === roomData.hostId ||
              (roomData.host?.id && user.id === roomData.host.id) ||
              roomData.myParticipant?.role === "HOST")
        );
        let myParticipant = roomData.myParticipant;

        // If user is host, navigate directly into discussion room
        if (isUserHost) {
          playJoinSound();
          navigate(`/room/${encodeURIComponent(roomId)}`, {
            replace: true,
            state: {
              ...location.state,
              roomName: roomData.name,
              topic: roomData.topic,
              durationMinutes: roomData.duration,
              hostName: roomData.host?.name,
              cameraEnabled,
              microphoneEnabled,
            },
          });
          return;
        }

        // If already approved, navigate directly into discussion room
        if (myParticipant?.status === "ACTIVE") {
          playJoinSound();
          navigate(`/room/${encodeURIComponent(roomId)}`, {
            replace: true,
            state: {
              ...location.state,
              roomName: roomData.name,
              topic: roomData.topic,
              durationMinutes: roomData.duration,
              hostName: roomData.host?.name,
              cameraEnabled,
              microphoneEnabled,
            },
          });
          return;
        }

        if (myParticipant?.status === "REJECTED") {
          setIsDeclined(true);
          if (!hasPlayedDeclinedSound.current) {
            hasPlayedDeclinedSound.current = true;
            playDeclinedSound();
          }
          return;
        }

        if (myParticipant?.status === "REMOVED") {
          setIsDeclined(true);
          setErrorMessage("You were disqualified from this discussion room and cannot rejoin.");
          return;
        }

        // Bug fix: User is not yet a participant in this GD (or left previously)
        // Auto-request to join so they become PENDING and host gets the approval alert
        if (!myParticipant || myParticipant.status === "LEFT") {
          if (!isJoiningRef.current) {
            isJoiningRef.current = true;
            try {
              const joinRes = await roomApi.join(roomId, token);
              if (!isSubscribed) return;

              if (joinRes.success && joinRes.data?.participant) {
                const newStatus = joinRes.data.participant.status;
                if (newStatus === "ACTIVE") {
                  playJoinSound();
                  navigate(`/room/${encodeURIComponent(roomId)}`, {
                    replace: true,
                    state: {
                      ...location.state,
                      roomName: roomData.name,
                      topic: roomData.topic,
                      durationMinutes: roomData.duration,
                      hostName: roomData.host?.name,
                      cameraEnabled,
                      microphoneEnabled,
                    },
                  });
                  return;
                }
                if (newStatus === "REJECTED") {
                  setIsDeclined(true);
                  if (!hasPlayedDeclinedSound.current) {
                    hasPlayedDeclinedSound.current = true;
                    playDeclinedSound();
                  }
                  return;
                }
              } else if (joinRes.message && !joinRes.message.includes("already joined")) {
                setErrorMessage(joinRes.message);
              }
            } catch (joinErr) {
              const msg = joinErr instanceof Error ? joinErr.message : "";
              if (!msg.includes("already joined")) {
                console.error("Auto-join error in waiting room:", joinErr);
              }
            } finally {
              isJoiningRef.current = false;
            }
          }
        }
      } catch {
        // Non-blocking poll attempt
      }
    };

    checkApproval();
    const pollInterval = window.setInterval(checkApproval, 2500);

    return () => {
      isSubscribed = false;
      window.clearInterval(pollInterval);
    };
  }, [roomId, user, navigate, location.state, cameraEnabled, microphoneEnabled, isDeclined]);

  return (
    <div className="relative flex h-dvh max-h-dvh w-full overflow-hidden flex-col justify-between bg-[#0b0a0e] bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat text-[#fafafa] selection:bg-indigo-500/30 selection:text-white">
      {/* Top Header */}
      <header className="flex items-center justify-between border-b border-white/10 bg-[#0b0a0e]/90 px-4 py-2.5 sm:px-6 sm:py-3.5 backdrop-blur-md shrink-0 transition-colors">
        {/* Left: Logo & Room Information */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <Link
            to="/"
            aria-label="GD Arena home"
            className="flex size-10 sm:size-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#16151a] p-1.5 sm:p-2 transition-transform hover:scale-105"
          >
            <img src={logo} alt="GD Arena icon" className="size-full object-contain rounded-md" />
          </Link>

          <div className="flex flex-col min-w-0">
            {/* Top Line: Topic Name */}
            <h1 className="text-sm sm:text-lg font-bold text-white tracking-tight leading-snug truncate max-w-[180px] xs:max-w-xs sm:max-w-md md:max-w-xl">
              {topicName}
            </h1>
            {/* Subtitle: Hosted by & Duration only */}
            <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-sm text-zinc-400">
              <span className="truncate max-w-[110px] xs:max-w-[160px] sm:max-w-none">
                Hosted by <span className="font-medium text-zinc-200">{hostName}</span>
              </span>
              <span className="text-zinc-600">|</span>
              <span className="flex items-center gap-1 text-zinc-300 shrink-0">
                <Clock3 className="size-3 sm:size-3.5 text-zinc-400 shrink-0" />
                <span>{durationMinutes}m</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Info Button Only */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setIsInfoDialogOpen(true)}
                aria-label="Before you join guidelines"
                className="flex size-9 sm:size-10 items-center justify-center rounded-full border border-white/10 bg-[#16151a] text-zinc-300 hover:text-white hover:border-white/20 hover:bg-[#23222a] transition-colors"
              >
                <Info className="size-4 sm:size-4.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Before you join guidelines</TooltipContent>
          </Tooltip>
        </div>
      </header>

      {/* Main Center Area: Illustration + Waiting Status OR Declined/Error Message */}
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-2 sm:py-6 text-center my-auto overflow-y-auto w-full pb-24 sm:pb-6">
        {errorMessage ? (
          <div className="flex flex-col items-center max-w-md w-full mx-auto rounded-2xl border border-rose-500/30 bg-[#16151a]/95 p-6 sm:p-7 shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex size-14 sm:size-16 items-center justify-center rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 mb-4 shadow-lg shadow-rose-500/10 shrink-0">
              <AlertCircle className="size-7 sm:size-8" />
            </div>
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-white tracking-tight">
              Unable to Join Discussion
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-sm">
              {errorMessage}
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
              <Button
                variant="outline"
                onClick={() => navigate("/join-room")}
                className="w-full sm:flex-1 h-10 sm:h-11 rounded-xl border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 hover:text-white text-xs sm:text-sm font-medium"
              >
                Join Another Room
              </Button>
              <Button
                onClick={() => navigate(user?.role === "ADMIN" ? "/dashboard" : "/profile")}
                className="w-full sm:flex-1 h-10 sm:h-11 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-medium shadow-none"
              >
                {user?.role === "ADMIN" ? "Go to Dashboard" : "Go to Profile"}
              </Button>
            </div>
          </div>
        ) : isDeclined ? (
          <div className="flex flex-col items-center max-w-md w-full mx-auto rounded-2xl border border-rose-500/30 bg-[#16151a]/95 p-6 sm:p-7 shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex size-14 sm:size-16 items-center justify-center rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 mb-4 shadow-lg shadow-rose-500/10 shrink-0">
              <XCircle className="size-7 sm:size-8" />
            </div>
            <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-white tracking-tight">
              Join Request Declined
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-sm">
              The host has declined your request to join <span className="text-zinc-200 font-medium">&quot;{topicName}&quot;</span>.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
              <Button
                variant="outline"
                onClick={() => navigate("/join-room")}
                className="w-full sm:flex-1 h-10 sm:h-11 rounded-xl border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 hover:text-white text-xs sm:text-sm font-medium"
              >
                Join Another Room
              </Button>
              <Button
                onClick={() => navigate("/")}
                className="w-full sm:flex-1 h-10 sm:h-11 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs sm:text-sm font-medium shadow-none"
              >
                Go to Home Page
              </Button>
            </div>
          </div>
        ) : (
          <>
            <img
              src={waitingImage}
              alt="Waiting for host approval"
              className="max-h-[20dvh] sm:max-h-[38dvh] w-auto max-w-[220px] sm:max-w-[420px] object-contain drop-shadow-xl mb-2 sm:mb-6"
            />
            <h2 className="flex items-center justify-center gap-2 text-lg sm:text-2xl font-bold text-white tracking-tight">
              <LoaderCircle aria-hidden="true" className="size-4.5 sm:size-6 animate-spin text-amber-400 shrink-0" />
              Waiting for host approval...
            </h2>
            <p className="mt-1.5 max-w-sm sm:max-w-md text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Your request has been sent to the host. You&apos;ll join automatically once approved.
            </p>
          </>
        )}
      </main>

      {/* Floating Compact User Preview Card (hidden when declined) */}
      {!isDeclined && (
        <aside
          aria-label="Your camera preview"
          className="fixed bottom-20 right-3 sm:bottom-6 sm:right-6 z-20 w-32 sm:w-52 aspect-[16/10] overflow-hidden rounded-xl border border-white/15 bg-[#16151d] bg-[linear-gradient(160deg,#17161d_12%,#2f1d3c_100%)] flex items-center justify-center shadow-2xl"
        >
          {cameraEnabled ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              aria-label="Your live camera preview"
              className="absolute inset-0 size-full scale-x-[-1] object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center">
              <Avatar className="size-11 sm:size-12 border border-white/20">
                {user?.avatarUrl && (
                  <AvatarImage src={user.avatarUrl} alt={guestName} className="object-cover" />
                )}
                <AvatarFallback className="bg-violet-600/35 text-violet-200 text-sm font-semibold">
                  {getInitials(guestName)}
                </AvatarFallback>
              </Avatar>
            </div>
          )}
          <span className="absolute bottom-2 left-2.5 max-w-[calc(100%-1rem)] truncate text-[11px] sm:text-xs font-medium text-white/90 drop-shadow">
            {guestName}
          </span>
        </aside>
      )}

      {/* Bottom Floating Controls (hidden when declined) */}
      {!isDeclined && (
        <div className="flex justify-center pb-4 sm:pb-6 pt-1 shrink-0 z-30 relative">
          <nav
            aria-label="Waiting room controls"
            className="flex items-center gap-3 sm:gap-4 rounded-full border border-white/10 bg-[#16151a]/95 p-1.5 sm:p-2.5 backdrop-blur-md"
          >
            {/* Microphone Button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  onClick={() => {
                    setCameraError("");
                    setMicrophoneEnabled((enabled) => !enabled);
                  }}
                  className={`size-11 sm:size-12 rounded-full transition-colors shadow-none ${
                    microphoneEnabled
                      ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                      : "bg-[#27262e] hover:bg-[#34333d] text-zinc-300 border border-white/10"
                  }`}
                  aria-label={microphoneEnabled ? "Mute microphone" : "Unmute microphone"}
                >
                  {microphoneEnabled ? (
                    <Mic className="size-5" />
                  ) : (
                    <MicOff className="size-5" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{microphoneEnabled ? "Mute Microphone" : "Unmute Microphone"}</TooltipContent>
            </Tooltip>

            {/* Camera Button: identical styling to Mic */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  onClick={() => {
                    setCameraError("");
                    setCameraEnabled((enabled) => !enabled);
                  }}
                  className={`size-11 sm:size-12 rounded-full transition-colors shadow-none ${
                    cameraEnabled
                      ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                      : "bg-[#27262e] hover:bg-[#34333d] text-zinc-300 border border-white/10"
                  }`}
                  aria-label={cameraEnabled ? "Turn camera off" : "Turn camera on"}
                >
                  {cameraEnabled ? (
                    <Camera className="size-5" />
                  ) : (
                    <CameraOff className="size-5" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{cameraEnabled ? "Turn Camera Off" : "Turn Camera On"}</TooltipContent>
            </Tooltip>

            {/* Leave Button: Red with door icon (LogOut), no shadow */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon"
                  onClick={() => navigate("/join-room")}
                  className="size-11 sm:size-12 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-none transition-colors"
                  aria-label="Leave waiting room"
                >
                  <LogOut className="size-5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Leave Waiting Room</TooltipContent>
            </Tooltip>
          </nav>
        </div>
      )}

      {/* "Before You Join" Dialog (Shown on click of Info (i) button) */}
      <Dialog open={isInfoDialogOpen} onOpenChange={setIsInfoDialogOpen}>
        <DialogContent className="max-w-md border-white/10 bg-[#16151a] text-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Before you join</DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs sm:text-sm">
              Please review these guidelines before joining the discussion
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-3.5 pt-2">
            {BEFORE_YOU_JOIN_GUIDELINES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <li key={idx} className="flex items-center gap-3.5">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.06] text-zinc-300">
                    <Icon className="size-4" />
                  </div>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-snug">
                    {item.text}
                  </p>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}
