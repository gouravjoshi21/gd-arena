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

  useEffect(() => {
    if (!cameraEnabled) return;

    let isCurrent = true;
    let stream: MediaStream | undefined;

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraEnabled(false);
      setCameraError("Camera access is not supported by this browser.");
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
        if (videoRef.current) videoRef.current.srcObject = cameraStream;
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
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [cameraEnabled]);

  useEffect(() => {
    if (!microphoneEnabled) return;

    let isCurrent = true;
    let stream: MediaStream | undefined;

    if (!navigator.mediaDevices?.getUserMedia) {
      setMicrophoneEnabled(false);
      setCameraError("Microphone access is not supported by this browser.");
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
    <div className="flex min-h-screen flex-col bg-[#070d18] text-white">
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
          className="mb-3 w-full max-w-[480px] object-contain"
        />
        <h1 className="flex items-center gap-2 text-base font-medium text-white">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-amber-300" />
          Waiting for host approval...
        </h1>
        <p className="mt-1 max-w-sm text-xs leading-4 text-white/75">
          Your request has been sent to the host. You&apos;ll join automatically once
          approved.
        </p>
      </main>
      <aside
        aria-label="Camera preview"
        className="fixed bottom-20 right-4 z-20 w-40 overflow-hidden rounded-2xl border border-white/[0.12] bg-[#211a2b] shadow-xl sm:bottom-20 sm:right-6"
      >
        <div className="relative aspect-[3/2] overflow-hidden bg-[linear-gradient(160deg,#17131d_12%,#30203d_100%)]">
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
              <span className="flex size-9 items-center justify-center rounded-full bg-white/30 text-[10px] font-medium text-white">
                {getInitials(localStorage.getItem("gd_arena_guest_name") || "You")}
              </span>
            </div>
          )}
          <span className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate text-[8px] font-medium text-white/85">
            {localStorage.getItem("gd_arena_guest_name") || "You"}
          </span>
        </div>
        {cameraError && <span role="alert" className="sr-only">{cameraError}</span>}
      </aside>
      <nav
        aria-label="Waiting room controls"
        className="fixed bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-[#25232a]/95 p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.45)] backdrop-blur-md sm:bottom-5 sm:gap-2.5 sm:p-2"
      >
        <button
          type="button"
          aria-label="Device settings are not available"
          title="Device settings are not available"
          disabled
          className="flex size-9 cursor-not-allowed items-center justify-center rounded-full bg-[#45434a] text-white/75 opacity-80 sm:size-10"
        >
          <Settings aria-hidden="true" className="size-4" />
        </button>
        <button
          type="button"
          aria-label={microphoneEnabled ? "Turn microphone off" : "Turn microphone on"}
          aria-pressed={microphoneEnabled}
          onClick={() => {
            setCameraError("");
            setMicrophoneEnabled((enabled) => !enabled);
          }}
          className={`flex size-9 items-center justify-center rounded-full text-white transition-colors sm:size-10 ${
            microphoneEnabled
              ? "bg-emerald-600 hover:bg-emerald-500"
              : "bg-[#45434a] hover:bg-[#57555d]"
          }`}
        >
          {microphoneEnabled ? (
            <Mic aria-hidden="true" className="size-4" />
          ) : (
            <MicOff aria-hidden="true" className="size-4" />
          )}
        </button>
        <button
          type="button"
          aria-label={cameraEnabled ? "Turn camera off" : "Turn camera on"}
          aria-pressed={cameraEnabled}
          onClick={() => {
            setCameraError("");
            setCameraEnabled((enabled) => !enabled);
          }}
          className={`flex size-9 items-center justify-center rounded-full text-white transition-colors sm:size-10 ${
            cameraEnabled
              ? "bg-emerald-600 hover:bg-emerald-500"
              : "bg-red-700 hover:bg-red-600"
          }`}
        >
          {cameraEnabled ? (
            <Camera aria-hidden="true" className="size-4" />
          ) : (
            <CameraOff aria-hidden="true" className="size-4" />
          )}
        </button>
        <button
          type="button"
          aria-label="Leave waiting room"
          onClick={() => navigate("/join-room")}
          className="flex size-9 items-center justify-center rounded-full bg-red-800 text-white transition-colors hover:bg-red-700 sm:size-10"
        >
          <PhoneOff aria-hidden="true" className="size-4" />
        </button>
      </nav>
    </div>
  );
}
