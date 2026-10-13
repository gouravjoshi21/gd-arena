import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  CalendarCheck,
  Camera,
  CameraOff,
  Check,
  Clock3,
  Copy,
  Mic,
  MicOff,
  Settings,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Header } from "@/components/layout/header";

interface PreJoinSetup {
  roomName?: string;
  topic?: string;
  durationMinutes?: number;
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
  };
}

export function PreJoinPage() {
  const { roomId = "" } = useParams<{ roomId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const setup = readSetup(location.state);
  const videoRef = useRef<HTMLVideoElement>(null);
  const displayName = localStorage.getItem("gd_arena_guest_name") || "Guest";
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

  const handleJoin = () => {
    navigate(`/room/${encodeURIComponent(roomId)}`, {
      state: location.state,
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0b0a0e] bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat text-foreground">
      <Header />
      <main className="flex flex-1 flex-col items-center px-5 pb-10 pt-10 sm:px-7 sm:pt-[88px]">
        <h1 className="text-center text-2xl font-medium leading-7 tracking-tight text-[#fafafa] sm:text-[26px]">
          Ready to join?
        </h1>

        <section
          aria-label="Room preview"
          className="mt-8 grid w-full max-w-[640px] grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5"
        >
          <div className="flex min-w-0 flex-col justify-between rounded-xl p-3 pb-0 sm:h-[300px] sm:rounded-2xl sm:p-4 sm:pb-0">
            <div>
              <h2 className="truncate text-base font-medium leading-5 text-[#fafafa]">
                {setup.topic || "Impact of AI on Employment"}
              </h2>
              <p className="mt-1 truncate text-xs text-[#a1a1aa]">
                {setup.roomName
                  ? `Room: ${setup.roomName} · Hosted by you`
                  : "Hosted by: Diksha Verma"}
              </p>

              <dl className="mt-3 space-y-2">
                <div className="flex min-h-9 items-center gap-2">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-[#d4d4d8]">
                    <Clock3 aria-hidden="true" className="size-3.5" />
                  </span>
                  <dt className="text-sm text-[#e4e4e7]">Duration</dt>
                  <dd className="ml-auto">
                    <Badge variant="secondary" className="bg-white/[0.08] text-[#d4d4d8]">
                      {setup.durationMinutes ? `${setup.durationMinutes} min` : "30 min"}
                    </Badge>
                  </dd>
                </div>

                <div className="flex min-h-9 items-center gap-2">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-[#d4d4d8]">
                    <CalendarCheck aria-hidden="true" className="size-3.5" />
                  </span>
                  <dt className="text-sm text-[#e4e4e7]">Status</dt>
                  <dd className="ml-auto">
                    <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                      Waiting
                    </Badge>
                  </dd>
                </div>

                <div className="flex min-h-9 items-center gap-2">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-[#d4d4d8]">
                    <Copy aria-hidden="true" className="size-3.5" />
                  </span>
                  <dt className="text-sm text-[#e4e4e7]">Room Code</dt>
                  <dd className="ml-auto flex min-w-0 items-center gap-2">
                    <span className="max-w-[180px] truncate font-mono text-xs text-[#fafafa]">
                      {roomId}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={handleCopyRoomCode}
                      aria-label={copied ? "Room code copied" : "Copy room code"}
                      className="size-7 text-[#d4d4d8] hover:text-white hover:bg-white/[0.08]"
                    >
                      {copied ? (
                        <Check aria-hidden="true" className="size-4 text-emerald-400" />
                      ) : (
                        <Copy aria-hidden="true" className="size-4" />
                      )}
                    </Button>
                  </dd>
                </div>

                <div className="flex min-h-9 items-center gap-2">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-[#d4d4d8]">
                    <Users aria-hidden="true" className="size-3.5" />
                  </span>
                  <dt className="text-sm text-[#e4e4e7]">Participants</dt>
                  <dd className="ml-auto text-right text-xs text-[#a1a1aa]">
                    Join to see who's here
                  </dd>
                </div>
              </dl>
            </div>

            {deviceError && (
              <p role="alert" className="mt-4 text-xs leading-5 text-red-400">
                {deviceError}
              </p>
            )}

            <Button
              type="button"
              onClick={handleJoin}
              className="mt-3 h-9 w-full rounded-lg bg-[#f4f4f5] text-xs font-medium text-[#18181b] hover:bg-white"
            >
              Join now
            </Button>
          </div>

          <div className="relative flex h-72 flex-col overflow-hidden rounded-xl border border-white/[0.12] bg-[#404047]/32 p-3 sm:h-[300px] sm:rounded-2xl sm:p-4">
            <div className="flex items-center justify-between">
              <span className="max-w-[65%] truncate text-xs font-medium text-[#e4e4e7]">
                {displayName}
              </span>
              <button
                type="button"
                aria-label="Device settings unavailable"
                title="Device settings are not available"
                disabled
                className="flex size-8 items-center justify-center rounded-lg text-white"
              >
                <Settings aria-hidden="true" className="size-4" />
              </button>
            </div>

            <div className="relative mt-2 flex flex-1 items-center justify-center overflow-hidden rounded-xl">
              {cameraEnabled ? (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  aria-label="Camera preview"
                  className="absolute inset-0 size-full object-cover"
                />
              ) : (
                <div className="-translate-y-3 flex flex-col items-center gap-2 text-[#fafafa]">
                  <span className="flex size-11 items-center justify-center rounded-full bg-white/[0.07]">
                    <CameraOff aria-hidden="true" className="size-4 text-[#d4d4d8]" />
                  </span>
                  <span className="text-sm">Camera is off</span>
                </div>
              )}

              <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-3">
                <Button
                  type="button"
                  size="icon"
                  aria-label={microphoneEnabled ? "Turn microphone off" : "Turn microphone on"}
                  aria-pressed={microphoneEnabled}
                  onClick={() => setMicrophoneEnabled((enabled) => !enabled)}
                  className={`size-10 rounded-full text-white transition-colors ${
                    microphoneEnabled
                      ? "bg-emerald-600 hover:bg-emerald-500"
                      : "bg-red-700 hover:bg-red-600"
                  }`}
                >
                  {microphoneEnabled ? (
                    <Mic aria-hidden="true" className="size-4" />
                  ) : (
                    <MicOff aria-hidden="true" className="size-4" />
                  )}
                </Button>
                <Button
                  type="button"
                  size="icon"
                  aria-label={cameraEnabled ? "Turn camera off" : "Turn camera on"}
                  aria-pressed={cameraEnabled}
                  onClick={() => setCameraEnabled((enabled) => !enabled)}
                  className={`size-10 rounded-full text-white transition-colors ${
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
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
