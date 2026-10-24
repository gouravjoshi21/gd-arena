import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, X, Check, Loader2, UserCheck, Clock3, Info } from "lucide-react";
import { useRoomContext } from "@livekit/components-react";
import { RoomEvent, type RemoteParticipant, type Participant } from "livekit-client";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  useFullscreen,
  useRoomParticipants,
  useRoomTimer,
  useLiveTranscription,
  useWaitingParticipants,
} from "./hooks";
import { RoomHeader } from "./room-header";
import { StageSpeakerView } from "./stage-speaker-view";
import { ParticipantThumbnails } from "./participant-thumbnails";
import { ParticipantListSidebar } from "./participant-list-sidebar";
import { RoomControls } from "./room-controls";
import { RoomNotesModal } from "./room-notes-modal";
import type { RoomStatus } from "./types";
import { roomApi } from "@/lib/api";
import { playJoinSound, playHandRaiseSound, playGdStartedSound } from "@/lib/sound-effects";

interface ActiveLiveRoomProps {
  roomId: string;
  guestName: string;
  participantId?: string;
  topic?: string;
  topicDescription?: string;
  hostName?: string;
  durationSeconds?: number;
  isHost?: boolean;
  initialStatus?: RoomStatus;
  initialStartedAt?: number;
  onLeave: () => void;
  onNavigatingToResults?: () => void;
}

/**
 * Inner component mounted inside <LiveKitRoom>.
 * Coordinates all real-time participants, stage view, controls, and timers.
 */
export function ActiveLiveRoom({
  roomId,
  guestName,
  participantId: propParticipantId,
  topic,
  topicDescription,
  hostName,
  durationSeconds,
  isHost,
  initialStatus,
  initialStartedAt,
  onLeave,
  onNavigatingToResults,
}: ActiveLiveRoomProps) {
  const room = useRoomContext();
  const navigate = useNavigate();

  const [isHandRaised, setIsHandRaised] = useState(false);
  const [remoteHandRaisedMap, setRemoteHandRaisedMap] = useState<Record<string, boolean>>({});
  const [notesOpen, setNotesOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isGuidelinesOpen, setIsGuidelinesOpen] = useState(false);
  const [isEndingRoom, setIsEndingRoom] = useState(false);

  // Fullscreen management for speaker stage
  const { isFullscreen, toggleFullscreen } = useFullscreen("speaker-video-card");

  // Helper to reliably navigate to the results page without triggering leave redirects
  const navigateToResults = useCallback(() => {
    setIsEndingRoom(true);
    if (onNavigatingToResults) onNavigatingToResults();
    try {
      room.disconnect();
    } catch {}
    navigate(`/room/${encodeURIComponent(roomId)}/results`, { replace: true });
  }, [roomId, room, navigate, onNavigatingToResults]);

  // Host ends discussion: broadcasts GD_ENDED immediately, calls server API, then redirects
  const handleEndDiscussion = useCallback(async () => {
    if (isEndingRoom) return;
    setIsEndingRoom(true);
    if (onNavigatingToResults) onNavigatingToResults();

    // 1. Immediately broadcast GD_ENDED to all participants in the room
    try {
      const payload = JSON.stringify({ type: "GD_ENDED", roomId });
      room.localParticipant.publishData(new TextEncoder().encode(payload), { reliable: true });
    } catch (err) {
      console.warn("Failed to broadcast GD_ENDED over LiveKit:", err);
    }

    const token = localStorage.getItem("accessToken") || "";
    try {
      await roomApi.endRoom(roomId, token);
    } catch (err) {
      console.error("Failed to end discussion:", err);
    } finally {
      navigateToResults();
    }
  }, [roomId, room, isEndingRoom, onNavigatingToResults, navigateToResults]);

  // Room status and timer
  const { roomStatus, formattedTime, startDiscussion } = useRoomTimer({
    initialSeconds: durationSeconds,
    initialStatus: initialStatus || "Waiting",
    initialStartedAt,
    onTimeExpired: () => {
      if (isHost) {
        void handleEndDiscussion();
      } else {
        // Participant: when countdown hits 0, allow brief buffer for host's request then navigate to results
        setTimeout(() => {
          navigateToResults();
        }, 2500);
      }
    },
  });

  // Host waiting participants approval management
  const {
    waitingParticipants,
    reviewingId,
    actionError: waitingActionError,
    setActionError: setWaitingActionError,
    handleReview,
  } = useWaitingParticipants({ roomId, isHost, room });

  // Real-time LiveKit participants and tracks
  const {
    realParticipants,
    selectedParticipantId,
    setSelectedParticipantId,
    activeSpeaker,
    activeSpeakerTrack,
    localCameraTrack,
    localMicrophoneTrack,
    getCameraTrack,
    localParticipant,
    isMicrophoneEnabled,
    isCameraEnabled,
    toggleMic,
    toggleCam,
    deviceError,
    setDeviceError,
  } = useRoomParticipants({ guestName, isHandRaised, isHost, remoteHandRaisedMap });

  const remoteParticipants = useMemo(
    () => realParticipants.filter((p) => !p.isLocal),
    [realParticipants]
  );

  // Participant identity: prefers passed actual participant ID, then reactive LiveKit identity, falls back to guestName
  const effectiveParticipantId = propParticipantId || localParticipant.identity || guestName || "Participant";

  // Live real-time audio transcription and subtitles (only active when GD is started)
  const isGdStarted = roomStatus === "In Progress";
  const {
    liveTranscripts,
    activeCaption,
    moderationAlert,
    clearModerationAlert,
    isTranscriptionConnected,
  } = useLiveTranscription({
    roomId,
    participantId: effectiveParticipantId,
    guestName,
    isMicrophoneEnabled,
    localMediaStreamTrack: localMicrophoneTrack,
    room,
    isGdStarted,
  });

  // Initialize remote hand raises from existing peers' metadata
  useEffect(() => {
    const initialMap: Record<string, boolean> = {};
    room.remoteParticipants.forEach((p) => {
      if (p.metadata) {
        try {
          const parsed = JSON.parse(p.metadata);
          if (parsed.handRaised) initialMap[p.identity] = true;
        } catch {}
      }
    });
    setRemoteHandRaisedMap(initialMap);
  }, [room]);

  // LiveKit event listeners for participant join, metadata change, and data broadcasts
  useEffect(() => {
    const handleParticipantConnected = (_p: RemoteParticipant) => {
      playJoinSound();
    };

    const handleParticipantDisconnected = (p: RemoteParticipant) => {
      setRemoteHandRaisedMap((prev) => {
        const next = { ...prev };
        delete next[p.identity];
        return next;
      });
    };

    const handleMetadataChanged = (metadata: string | undefined, participant: Participant) => {
      if (metadata && !participant.isLocal) {
        try {
          const parsed = JSON.parse(metadata);
          if (typeof parsed.handRaised === "boolean") {
            setRemoteHandRaisedMap((prev) => ({
              ...prev,
              [participant.identity]: parsed.handRaised,
            }));
          }
        } catch {}
      }
    };

    const handleDataReceived = (payload: Uint8Array, participant?: RemoteParticipant) => {
      try {
        const text = new TextDecoder().decode(payload);
        const data = JSON.parse(text);

        if (data.type === "GD_STARTED") {
          startDiscussion(data.durationSeconds);
          playGdStartedSound();
        } else if (data.type === "GD_ENDED") {
          navigateToResults();
        } else if (data.type === "HAND_RAISE") {
          const pid = data.participantId || participant?.identity;
          if (pid) {
            setRemoteHandRaisedMap((prev) => ({
              ...prev,
              [pid]: Boolean(data.handRaised),
            }));
          }
          if (data.handRaised) {
            playHandRaiseSound();
          }
        }
      } catch (err) {
        console.error("Error handling LiveKit data message:", err);
      }
    };

    room.on(RoomEvent.ParticipantConnected, handleParticipantConnected);
    room.on(RoomEvent.ParticipantDisconnected, handleParticipantDisconnected);
    room.on(RoomEvent.ParticipantMetadataChanged, handleMetadataChanged);
    room.on(RoomEvent.DataReceived, handleDataReceived);

    return () => {
      room.off(RoomEvent.ParticipantConnected, handleParticipantConnected);
      room.off(RoomEvent.ParticipantDisconnected, handleParticipantDisconnected);
      room.off(RoomEvent.ParticipantMetadataChanged, handleMetadataChanged);
      room.off(RoomEvent.DataReceived, handleDataReceived);
    };
  }, [room, startDiscussion, navigateToResults]);

  // Hand raise toggling with audio and WebRTC broadcast
  const handleToggleHand = useCallback(() => {
    setIsHandRaised((prev) => {
      const next = !prev;
      if (next) {
        playHandRaiseSound();
      }
      try {
        room.localParticipant.setMetadata(JSON.stringify({ handRaised: next }));
        const payload = JSON.stringify({
          type: "HAND_RAISE",
          handRaised: next,
          participantId: room.localParticipant.identity,
        });
        room.localParticipant.publishData(new TextEncoder().encode(payload), {
          reliable: true,
        });
      } catch (err) {
        console.error("Failed to broadcast hand raise status:", err);
      }
      return next;
    });
  }, [room]);

  // Host starts the GD: updates DB, starts timer, broadcasts to all peers, plays sound
  const handleStartDiscussion = useCallback(async () => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      try {
        await roomApi.startRoom(roomId, token);
      } catch (err) {
        console.error("Failed to update room started status in DB:", err);
      }
    }

    const effectiveDuration = durationSeconds || 5 * 60;
    startDiscussion(effectiveDuration);
    playGdStartedSound();

    try {
      const payload = JSON.stringify({
        type: "GD_STARTED",
        startedAt: Date.now(),
        durationSeconds: effectiveDuration,
      });
      room.localParticipant.publishData(new TextEncoder().encode(payload), {
        reliable: true,
      });
    } catch (err) {
      console.error("Failed to broadcast GD_STARTED to peers:", err);
    }
  }, [roomId, room, startDiscussion, durationSeconds]);

  const handleCopyCode = useCallback(() => {
    navigator.clipboard.writeText(roomId).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }).catch((err) => {
      console.error("Failed to copy room code:", err);
    });
  }, [roomId]);

  const handleCopyLink = useCallback(() => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }).catch((err) => {
      console.error("Failed to copy room link:", err);
    });
  }, []);

  const handleLeaveRoom = useCallback(() => {
    room.disconnect();
    onLeave();
  }, [room, onLeave]);

  return (
    <>
      {/* Top Header Bar */}
      <RoomHeader
        roomId={roomId}
        topic={topic}
        topicDescription={topicDescription}
        hostName={hostName}
        participantCount={realParticipants.length}
        roomStatus={roomStatus}
        copiedCode={copiedCode}
        onCopyCode={handleCopyCode}
        isGuidelinesOpen={isGuidelinesOpen}
        onGuidelinesOpenChange={setIsGuidelinesOpen}
      />

      {/* Waiting participant approval alert banner for Host */}
      {isHost && waitingParticipants.length > 0 && (
        <div className="mx-3 mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-gradient-to-r from-amber-500/20 via-[#1a1410]/95 to-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 shadow-xl backdrop-blur-md animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500"></span>
            </span>
            <UserCheck className="h-4 w-4 text-amber-400 shrink-0" />
            <div className="flex items-baseline gap-1.5 truncate">
              <span className="font-semibold text-white">
                {waitingParticipants.length === 1
                  ? `${waitingParticipants[0].user?.name || "Participant"} is waiting for approval to join.`
                  : `${waitingParticipants.length} participants are waiting for approval to join.`}
              </span>
              {waitingParticipants.length === 1 && waitingParticipants[0].user?.email && (
                <span className="hidden sm:inline text-zinc-400 text-[11px]">
                  ({waitingParticipants[0].user.email})
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 ml-auto shrink-0">
            {waitingParticipants.length === 1 ? (
              <>
                <Button
                  size="sm"
                  disabled={reviewingId === waitingParticipants[0].id}
                  onClick={() => handleReview(waitingParticipants[0].id, "approve")}
                  className="h-7 bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-3 text-xs gap-1 shadow-sm"
                >
                  {reviewingId === waitingParticipants[0].id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>Admit</span>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={reviewingId === waitingParticipants[0].id}
                  onClick={() => handleReview(waitingParticipants[0].id, "reject")}
                  className="h-7 text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 px-2.5 text-xs gap-1"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Deny</span>
                </Button>
              </>
            ) : (
              <span className="text-[11px] text-amber-300 font-medium bg-amber-500/10 px-2 py-1 rounded-md border border-amber-500/20">
                Review in Sidebar &rarr;
              </span>
            )}
          </div>
        </div>
      )}

      {/* Waiting action error banner */}
      {waitingActionError && (
        <div className="mx-3 mt-2 flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span className="truncate">{waitingActionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setWaitingActionError(null)}
            className="text-rose-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Permission or device error banner */}
      {deviceError && (
        <div className="mx-3 mt-2 flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span className="truncate">{deviceError}</span>
          </div>
          <button
            type="button"
            onClick={() => setDeviceError(null)}
            className="text-rose-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Real-time speech moderation alert banner */}
      {moderationAlert && (
        <div className="mx-3 mt-2 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/15 px-3 py-2 text-xs text-amber-200 shadow-lg">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />
            <span className="font-semibold text-amber-300 shrink-0">Conduct Warning:</span>
            <span className="truncate text-amber-100">
              Inappropriate speech flagged ("{moderationAlert.flaggedText}"). Please maintain respectful discussion.
            </span>
          </div>
          <button
            type="button"
            onClick={clearModerationAlert}
            className="text-amber-400 hover:text-white p-1 cursor-pointer shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Grid Content Area */}
      <section
        aria-label="Discussion room content"
        className="flex flex-col lg:grid min-h-0 w-full min-w-0 flex-1 gap-2.5 overflow-y-auto px-0 py-1 sm:gap-5 sm:p-5 lg:grid-cols-[minmax(0,7fr)_minmax(280px,3fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-5 lg:overflow-hidden lg:p-6"
      >
        {/* Main Stage & Participant Video Bar — Behind Details Arena on scroll */}
        <div
          aria-label="Discussion and speaker area"
          className="sticky top-0 z-10 flex min-w-0 flex-col justify-start gap-2 sm:gap-3 bg-transparent px-2 sm:px-0 pt-0.5 pb-2 lg:static lg:bg-transparent lg:p-0 lg:min-h-0 lg:h-full lg:flex-1 lg:overflow-hidden shrink-0 lg:shrink"
        >
          {/* Discussion Room Status & Info Bar: Timer, Room Code, Status & Guidelines Info */}
          <div className="flex flex-wrap items-center gap-2 px-1 sm:px-0 pb-1 shrink-0">
            {/* Timer Pill in minutes */}
            <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-1 text-xs text-zinc-200 shadow-xs">
              <Clock3 className="size-3.5 text-violet-400 shrink-0" />
              <span className="font-mono font-medium">
                {roomStatus === "In Progress"
                  ? formattedTime
                  : durationSeconds
                  ? `${Math.round(durationSeconds / 60)} mins`
                  : formattedTime.includes(":")
                  ? `${parseInt(formattedTime.split(":")[0], 10)} mins`
                  : formattedTime}
              </span>
            </div>

            {/* Room Code Pill with # prefix (Click to copy) */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label="Copy room code"
                  className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] hover:bg-white/[0.1] px-2.5 py-1 text-xs text-zinc-200 font-mono transition-colors cursor-pointer shadow-xs"
                >
                  <span className="text-violet-400 font-bold">#</span>
                  <span className="font-semibold tracking-wide">{roomId}</span>
                  {copiedCode ? <Check className="size-3 text-emerald-400 shrink-0" /> : null}
                </button>
              </TooltipTrigger>
              <TooltipContent>{copiedCode ? "Room code copied!" : "Click to copy room code"}</TooltipContent>
            </Tooltip>

            {/* Status Badge Pill */}
            <div
              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-medium border shadow-xs ${
                roomStatus === "In Progress"
                  ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                  : "bg-amber-500/10 border-amber-500/25 text-amber-300"
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  roomStatus === "In Progress" ? "bg-emerald-400 animate-pulse" : "bg-amber-400 animate-pulse"
                }`}
              />
              <span>{roomStatus === "In Progress" ? "In Progress" : "Waiting for Host"}</span>
            </div>

            {/* Info / Guidelines button placed alongside these pills */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setIsGuidelinesOpen(true)}
                  aria-label="Room guidelines"
                  className="flex size-7 sm:size-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] hover:bg-white/[0.1] text-zinc-300 hover:text-white transition-colors cursor-pointer shadow-xs"
                >
                  <Info className="size-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Room guidelines</TooltipContent>
            </Tooltip>
          </div>

          {/* Main Stage Speaker Card */}
          <div className="flex-1 min-h-0 w-full flex items-center justify-center">
            <StageSpeakerView
              activeSpeaker={activeSpeaker}
              activeSpeakerTrack={activeSpeakerTrack}
              isSpeakerFullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
              activeCaption={activeCaption}
            />
          </div>

          {/* Participant Video Thumbnails Row */}
          <div className="shrink-0 w-full">
            <ParticipantThumbnails
              guestName={guestName}
              isHandRaised={isHandRaised}
              isMicrophoneEnabled={isMicrophoneEnabled}
              isCameraEnabled={isCameraEnabled}
              localCameraTrack={localCameraTrack}
              selectedParticipantId={selectedParticipantId}
              onSelectParticipant={setSelectedParticipantId}
              remoteParticipants={remoteParticipants}
              getCameraTrack={getCameraTrack}
              copiedLink={copiedLink}
              onCopyLink={handleCopyLink}
            />
          </div>
        </div>

        {/* Details Arena: Real Participants & Live Transcripts — Positioned in FRONT of video on scroll */}
        <div className="relative z-20 flex-1 w-full min-h-[100dvh] lg:min-h-0 flex flex-col p-0 pb-16 lg:pb-0">
          <ParticipantListSidebar
            participants={realParticipants}
            selectedParticipantId={selectedParticipantId}
            onSelectParticipant={setSelectedParticipantId}
            roomId={roomId}
            isHost={isHost}
            liveTranscripts={liveTranscripts}
            isTranscriptionConnected={isTranscriptionConnected}
            waitingParticipants={waitingParticipants}
            reviewingId={reviewingId}
            onReview={handleReview}
            waitingActionError={waitingActionError}
          />
        </div>
      </section>

      {/* Call Controls Navigation */}
      <RoomControls
        isMicrophoneEnabled={isMicrophoneEnabled}
        isCameraEnabled={isCameraEnabled}
        isHandRaised={isHandRaised}
        roomStatus={roomStatus}
        isHost={isHost}
        isEnding={isEndingRoom}
        onToggleMic={toggleMic}
        onToggleCam={toggleCam}
        onToggleHand={handleToggleHand}
        onOpenNotes={() => setNotesOpen(true)}
        onStartDiscussion={handleStartDiscussion}
        onEndDiscussion={handleEndDiscussion}
        onLeave={handleLeaveRoom}
      />

      {/* Notes Modal */}
      <RoomNotesModal
        isOpen={notesOpen}
        roomId={roomId}
        onClose={() => setNotesOpen(false)}
      />

      {/* Concluding Discussion Fullscreen Overlay */}
      {isEndingRoom && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md text-white animate-in fade-in duration-300">
          <div className="flex flex-col items-center space-y-4 max-w-sm text-center p-6 rounded-2xl border border-white/10 bg-[#121118]/90 shadow-2xl">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-violet-600/20 border border-violet-500/30 text-violet-400">
              <Loader2 className="size-7 animate-spin" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold tracking-tight text-white">Concluding Discussion</h3>
              <p className="text-xs text-neutral-400 leading-relaxed">
                Processing audio transcripts and generating AI evaluation... Redirecting to results page.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
