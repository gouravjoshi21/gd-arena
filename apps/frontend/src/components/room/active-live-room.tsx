import { useState, useMemo, useCallback, useEffect } from "react";
import { AlertCircle, X } from "lucide-react";
import { useRoomContext } from "@livekit/components-react";
import { RoomEvent, Track, type RemoteParticipant, type Participant } from "livekit-client";

import { useFullscreen, useRoomParticipants, useRoomTimer, useLiveTranscription } from "./hooks";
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
  topic?: string;
  hostName?: string;
  durationSeconds?: number;
  isHost?: boolean;
  initialStatus?: RoomStatus;
  initialStartedAt?: number;
  onLeave: () => void;
}

/**
 * Inner component mounted inside <LiveKitRoom>.
 * Coordinates all real-time participants, stage view, controls, and timers.
 */
export function ActiveLiveRoom({
  roomId,
  guestName,
  topic,
  hostName,
  durationSeconds,
  isHost,
  initialStatus,
  initialStartedAt,
  onLeave,
}: ActiveLiveRoomProps) {
  const room = useRoomContext();

  const [isHandRaised, setIsHandRaised] = useState(false);
  const [remoteHandRaisedMap, setRemoteHandRaisedMap] = useState<Record<string, boolean>>({});
  const [notesOpen, setNotesOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Fullscreen management for speaker stage
  const { isFullscreen, toggleFullscreen } = useFullscreen("speaker-video-card");

  // Room status and timer
  const { roomStatus, formattedTime, startDiscussion } = useRoomTimer({
    initialSeconds: durationSeconds,
    initialStatus: initialStatus || "Waiting",
    initialStartedAt,
  });

  // Real-time LiveKit participants and tracks
  const {
    realParticipants,
    selectedParticipantId,
    setSelectedParticipantId,
    activeSpeaker,
    activeSpeakerTrack,
    localCameraTrack,
    getCameraTrack,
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

  // Extract LiveKit microphone MediaStreamTrack for live ML transcription
  const localMicrophoneTrack = useMemo(() => {
    const pub = room.localParticipant.getTrackPublication(Track.Source.Microphone);
    return pub?.track?.mediaStreamTrack;
  }, [room.localParticipant, isMicrophoneEnabled]);

  // Live real-time audio transcription and subtitles
  const {
    liveTranscripts,
    activeCaption,
    moderationAlert,
    clearModerationAlert,
    isTranscriptionConnected,
  } = useLiveTranscription({
    roomId,
    participantId: room.localParticipant.identity,
    guestName,
    isMicrophoneEnabled,
    localMediaStreamTrack: localMicrophoneTrack,
    room,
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
  }, [room, startDiscussion]);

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

    startDiscussion();
    playGdStartedSound();

    try {
      const payload = JSON.stringify({
        type: "GD_STARTED",
        startedAt: Date.now(),
        durationSeconds,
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
        hostName={hostName}
        participantCount={realParticipants.length}
        timeRemainingFormatted={formattedTime}
        roomStatus={roomStatus}
        copiedCode={copiedCode}
        onCopyCode={handleCopyCode}
      />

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
        className="grid min-h-0 w-full min-w-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 sm:gap-5 sm:p-5 lg:grid-cols-[minmax(0,7fr)_minmax(280px,3fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-5 lg:overflow-hidden lg:p-6"
      >
        {/* Main Stage & Participant Video Bar */}
        <div
          aria-label="Discussion and speaker area"
          className="flex min-h-[45dvh] sm:min-h-[55dvh] min-w-0 flex-col justify-start gap-3 lg:min-h-0"
        >
          {/* Main Stage Speaker Card */}
          <StageSpeakerView
            activeSpeaker={activeSpeaker}
            activeSpeakerTrack={activeSpeakerTrack}
            isSpeakerFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            activeCaption={activeCaption}
          />

          {/* Participant Video Thumbnails Row */}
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

        {/* Sidebar: Real Participants & Live Transcripts in this Room */}
        <ParticipantListSidebar
          participants={realParticipants}
          selectedParticipantId={selectedParticipantId}
          onSelectParticipant={setSelectedParticipantId}
          roomId={roomId}
          isHost={isHost}
          liveTranscripts={liveTranscripts}
          isTranscriptionConnected={isTranscriptionConnected}
        />
      </section>

      {/* Call Controls Navigation */}
      <RoomControls
        isMicrophoneEnabled={isMicrophoneEnabled}
        isCameraEnabled={isCameraEnabled}
        isHandRaised={isHandRaised}
        roomStatus={roomStatus}
        isHost={isHost}
        onToggleMic={toggleMic}
        onToggleCam={toggleCam}
        onToggleHand={handleToggleHand}
        onOpenNotes={() => setNotesOpen(true)}
        onStartDiscussion={handleStartDiscussion}
        onLeave={handleLeaveRoom}
      />

      {/* Notes Modal */}
      <RoomNotesModal
        isOpen={notesOpen}
        roomId={roomId}
        onClose={() => setNotesOpen(false)}
      />
    </>
  );
}
