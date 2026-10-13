import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  LoaderCircle,
  Mic,
  MicOff,
  PhoneOff,
  Settings,
} from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { RoomHeader } from "@/components/room/room-header";
import { formatTime, getInitials } from "@/components/room/utils";
import waitingImage from "@/assets/images/waiting.png";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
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
}

function readWaitingRoomState(value: unknown): WaitingRoomState {
  if (typeof value !== "object" || value === null) return {};

  return {
    roomName:
      "roomName" in value && typeof value.roomName === "string"
        ? value.roomName
        : undefined,
    topic: "topic" in value && typeof value.topic === "string" ? value.topic : undefined,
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
  };
}

export function WaitingRoomPage() {
  const { roomId = "" } = useParams<{ roomId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const room = readWaitingRoomState(location.state);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [microphoneEnabled, setMicrophoneEnabled] = useState(false);
  const [cameraError, setCameraError] = useState("");

  const guestName = localStorage.getItem("gd_arena_guest_name") || "You";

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

  const handleCopyLink = () => {
    void navigator.clipboard.writeText(window.location.href).then(() => {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0b0a0e] bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat text-[#fafafa]">
      <RoomHeader
        roomId={roomId}
        roomName={room.roomName}
        topic={room.topic || "Discussion room"}
        participantCount={0}
        timeRemainingFormatted={
          room.durationMinutes ? formatTime(room.durationMinutes * 60) : "Duration pending"
        }
        roomStatus="Waiting"
        copiedLink={copiedLink}
        onCopyLink={handleCopyLink}
      />
      <main className="flex flex-1 flex-col items-center justify-center px-5 pb-20 text-center">
        <img
          src={waitingImage}
          alt=""
          className="mb-4 w-full max-w-[440px] object-contain drop-shadow-2xl"
        />
        <h1 className="flex items-center gap-2 text-base font-semibold text-white">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-amber-300" />
          Waiting for host approval...
        </h1>
        <p className="mt-1.5 max-w-sm text-xs leading-5 text-[#a1a1aa]">
          Your request has been sent to the host. You&apos;ll join automatically once
          approved.
        </p>
      </main>

      {/* Floating Preview PiP with shadcn Avatar */}
      <aside
        aria-label="Camera preview"
        className="fixed bottom-20 right-4 z-20 w-44 overflow-hidden rounded-2xl border border-[#3f3f46] bg-[#17161b] shadow-2xl sm:bottom-20 sm:right-6"
      >
        <div className="relative aspect-[3/2] overflow-hidden bg-[linear-gradient(160deg,#17161d_12%,#2f1d3c_100%)]">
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
            <div className="absolute inset-0 flex items-center justify-center">
              <Avatar className="size-10 border border-white/20">
                <AvatarFallback className="bg-violet-600/30 text-violet-300 text-xs font-semibold">
                  {getInitials(guestName)}
                </AvatarFallback>
              </Avatar>
            </div>
          )}
          <span className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate text-[9px] font-medium text-white/90">
            {guestName}
          </span>
        </div>
        {cameraError && <span role="alert" className="sr-only">{cameraError}</span>}
      </aside>

      {/* Waiting Room Bottom Controls with shadcn Tooltip & Button */}
      <nav
        aria-label="Waiting room controls"
        className="fixed bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-full border border-[#3f3f46] bg-[#17161b]/95 p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.6)] backdrop-blur-md sm:bottom-5 sm:gap-3 sm:p-2"
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              disabled
              className="size-9 sm:size-10 rounded-full border-none bg-[#24232a] text-[#a1a1aa] opacity-80"
              aria-label="Device settings"
            >
              <Settings className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Settings (disabled)</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              onClick={() => {
                setCameraError("");
                setMicrophoneEnabled((enabled) => !enabled);
              }}
              className={`size-9 sm:size-10 rounded-full transition-colors ${
                microphoneEnabled
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                  : "bg-[#27262e] hover:bg-[#34333d] text-[#fafafa] border border-[#3f3f46]/60"
              }`}
              aria-label={microphoneEnabled ? "Turn microphone off" : "Turn microphone on"}
            >
              {microphoneEnabled ? <Mic className="size-4" /> : <MicOff className="size-4" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{microphoneEnabled ? "Mute Microphone" : "Unmute Microphone"}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              onClick={() => {
                setCameraError("");
                setCameraEnabled((enabled) => !enabled);
              }}
              className={`size-9 sm:size-10 rounded-full transition-colors ${
                cameraEnabled
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                  : "bg-red-700 hover:bg-red-600 text-white"
              }`}
              aria-label={cameraEnabled ? "Turn camera off" : "Turn camera on"}
            >
              {cameraEnabled ? <Camera className="size-4" /> : <CameraOff className="size-4" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{cameraEnabled ? "Turn Camera Off" : "Turn Camera On"}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              variant="destructive"
              onClick={() => navigate("/join-room")}
              className="size-9 sm:size-10 rounded-full bg-rose-700 hover:bg-rose-600 text-white"
              aria-label="Leave waiting room"
            >
              <PhoneOff className="size-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Leave Waiting Room</TooltipContent>
        </Tooltip>
      </nav>
    </div>
  );
}
