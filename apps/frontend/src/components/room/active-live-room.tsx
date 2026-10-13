import { useState, useMemo, useCallback } from "react";
import { AlertCircle, X } from "lucide-react";
import { useRoomContext } from "@livekit/components-react";

import { useFullscreen, useRoomParticipants, useRoomTimer } from "./hooks";
import { RoomHeader } from "./room-header";
import { StageSpeakerView } from "./stage-speaker-view";
import { ParticipantThumbnails } from "./participant-thumbnails";
import { ParticipantListSidebar } from "./participant-list-sidebar";
import { RoomControls } from "./room-controls";
import { RoomNotesModal } from "./room-notes-modal";

interface ActiveLiveRoomProps {
  roomId: string;
  guestName: string;
  roomName?: string;
  topic?: string;
  hostName?: string;
  durationSeconds?: number;
  onLeave: () => void;
}

/**
 * Inner component mounted inside <LiveKitRoom>.
 * Coordinates all real-time participants, stage view, controls, and timers.
 */
export function ActiveLiveRoom({
  roomId,
  guestName,
  roomName,
  topic,
  hostName,
  durationSeconds,
  onLeave,
}: ActiveLiveRoomProps) {
  const room = useRoomContext();

  const [isHandRaised, setIsHandRaised] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Fullscreen management for speaker stage
  const { isFullscreen, toggleFullscreen } = useFullscreen("speaker-video-card");

  // Room status and timer
  const { roomStatus, formattedTime, startDiscussion } = useRoomTimer({
    initialSeconds: durationSeconds,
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
  } = useRoomParticipants({ guestName, isHandRaised });

  const remoteParticipants = useMemo(
    () => realParticipants.filter((p) => !p.isLocal),
    [realParticipants]
  );

  const handleCopyLink = useCallback(() => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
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
        roomName={roomName}
        topic={topic}
        hostName={hostName}
        participantCount={realParticipants.length}
        timeRemainingFormatted={formattedTime}
        roomStatus={roomStatus}
        copiedLink={copiedLink}
        onCopyLink={handleCopyLink}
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

      {/* Main Grid Content Area */}
      <section
        aria-label="Discussion room content"
        className="grid flex-1 grid-cols-1 gap-3 p-3 sm:gap-5 sm:p-5 lg:min-h-0 lg:grid-cols-[minmax(0,7fr)_minmax(260px,3fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-5 lg:p-6 overflow-y-auto lg:overflow-visible"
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

        {/* Sidebar: Real Participants in this Room */}
        <ParticipantListSidebar
          participants={realParticipants}
          selectedParticipantId={selectedParticipantId}
          onSelectParticipant={setSelectedParticipantId}
        />
      </section>

      {/* Call Controls Navigation */}
      <RoomControls
        isMicrophoneEnabled={isMicrophoneEnabled}
        isCameraEnabled={isCameraEnabled}
        isHandRaised={isHandRaised}
        roomStatus={roomStatus}
        onToggleMic={toggleMic}
        onToggleCam={toggleCam}
        onToggleHand={() => setIsHandRaised((prev) => !prev)}
        onOpenNotes={() => setNotesOpen(true)}
        onStartDiscussion={() => startDiscussion()}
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
