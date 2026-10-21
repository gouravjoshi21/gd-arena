import { useState, useMemo, useCallback, useEffect } from "react";
import {
  useLocalParticipant,
  useRemoteParticipants,
  useSpeakingParticipants,
  useTracks,
  isTrackReference,
  type TrackReference,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import type { RealParticipant } from "../types";

interface UseRoomParticipantsOptions {
  guestName: string;
  isHandRaised: boolean;
  isHost?: boolean;
  remoteHandRaisedMap?: Record<string, boolean>;
}

/**
 * Hook to manage LiveKit local/remote participants, media tracks, speaking status,
 * and audio/video hardware toggles.
 */
export function useRoomParticipants({
  guestName,
  isHandRaised,
  isHost,
  remoteHandRaisedMap,
}: UseRoomParticipantsOptions) {
  const { localParticipant, isMicrophoneEnabled, isCameraEnabled, microphoneTrack } = useLocalParticipant();
  const remoteParticipants = useRemoteParticipants();
  const speakingParticipants = useSpeakingParticipants();
  const cameraTracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: false }]);

  const localMicrophoneTrack = useMemo(() => {
    return microphoneTrack?.track?.mediaStreamTrack;
  }, [microphoneTrack, microphoneTrack?.track, microphoneTrack?.track?.mediaStreamTrack]);

  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null);
  const [deviceError, setDeviceError] = useState<string | null>(null);

  // Automatically update selectedParticipantId when someone speaks so they take the main stage and stay there until someone else speaks
  useEffect(() => {
    if (speakingParticipants.length > 0) {
      const live = speakingParticipants[0];
      const speakerId = live.identity === localParticipant.identity ? "you" : live.identity;
      setSelectedParticipantId(speakerId);
    }
  }, [speakingParticipants, localParticipant.identity]);

  // Map local and real remote LiveKit participants
  const realParticipants = useMemo<RealParticipant[]>(() => {
    const list: RealParticipant[] = [];

    // 1. Local user
    const isLocalSpeaking = speakingParticipants.some(
      (p) => p.identity === localParticipant.identity
    );
    list.push({
      id: "you",
      name: `${guestName} (You)`,
      status: isLocalSpeaking ? "Speaking" : "Online",
      isHost: Boolean(isHost),
      isMuted: !isMicrophoneEnabled,
      handRaised: isHandRaised,
      isLocal: true,
    });

    // 2. Real remote LiveKit peers
    remoteParticipants.forEach((rp) => {
      const isSpeaking = speakingParticipants.some((p) => p.identity === rp.identity);
      const userIdMatch = /^user-(\d+)$/.exec(rp.identity);
      const userId = userIdMatch ? Number(userIdMatch[1]) : undefined;
      let isRemoteHandRaised = Boolean(remoteHandRaisedMap?.[rp.identity]);
      if (!isRemoteHandRaised && rp.metadata) {
        try {
          const parsed = JSON.parse(rp.metadata);
          if (parsed.handRaised) isRemoteHandRaised = true;
        } catch {
          // ignore
        }
      }

      list.push({
        id: rp.identity,
        userId: userId && Number.isSafeInteger(userId) ? userId : undefined,
        name: rp.name || rp.identity,
        status: isSpeaking ? "Speaking" : "Online",
        isHost: false,
        isMuted: !rp.isMicrophoneEnabled,
        handRaised: isRemoteHandRaised,
        isLocal: false,
      });
    });

    return list;
  }, [
    guestName,
    localParticipant.identity,
    isMicrophoneEnabled,
    isHandRaised,
    isHost,
    remoteParticipants,
    speakingParticipants,
    remoteHandRaisedMap,
  ]);

  // Active speaker resolution: Priority: currently speaking > explicitly clicked > remote peer > local
  const activeSpeaker = useMemo(() => {
    if (speakingParticipants.length > 0) {
      const live = speakingParticipants[0];
      if (live.identity === localParticipant.identity) {
        return realParticipants.find((p) => p.id === "you") || realParticipants[0];
      }
      const remote = realParticipants.find((p) => p.id === live.identity);
      if (remote) return remote;
    }

    if (selectedParticipantId) {
      const selected = realParticipants.find((p) => p.id === selectedParticipantId);
      if (selected) return selected;
    }

    if (realParticipants.length > 1) {
      return realParticipants[1];
    }
    return realParticipants[0];
  }, [
    speakingParticipants,
    localParticipant.identity,
    realParticipants,
    selectedParticipantId,
  ]);

  // Active speaker camera track reference
  const activeSpeakerTrack = useMemo(() => {
    if (!activeSpeaker) return null;
    const targetIdentity =
      activeSpeaker.id === "you" ? localParticipant.identity : activeSpeaker.id;
    const track = cameraTracks.find(
      (t) =>
        t.participant.identity === targetIdentity &&
        t.source === Track.Source.Camera &&
        !t.publication?.isMuted
    );
    return track && isTrackReference(track) ? track : null;
  }, [activeSpeaker, localParticipant.identity, cameraTracks]);

  // Local camera track reference
  const localCameraTrack = useMemo(() => {
    const track = cameraTracks.find(
      (t) =>
        t.participant.identity === localParticipant.identity &&
        t.source === Track.Source.Camera &&
        !t.publication?.isMuted
    );
    return track && isTrackReference(track) ? track : null;
  }, [cameraTracks, localParticipant.identity]);

  // Helper to query camera track for any participant
  const getCameraTrack = useCallback(
    (id: string): TrackReference | null => {
      const targetIdentity = id === "you" ? localParticipant.identity : id;
      const track = cameraTracks.find(
        (t) =>
          t.participant.identity === targetIdentity &&
          t.source === Track.Source.Camera &&
          !t.publication?.isMuted
      );
      return track && isTrackReference(track) ? track : null;
    },
    [cameraTracks, localParticipant.identity]
  );

  // Toggle LiveKit Microphone
  const toggleMic = useCallback(async () => {
    setDeviceError(null);
    try {
      await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
    } catch (err) {
      console.error("Mic error:", err);
      setDeviceError(
        "Microphone permission was denied. Please allow microphone permissions in your browser."
      );
    }
  }, [localParticipant, isMicrophoneEnabled]);

  // Toggle LiveKit Camera
  const toggleCam = useCallback(async () => {
    setDeviceError(null);
    try {
      await localParticipant.setCameraEnabled(!isCameraEnabled);
    } catch (err) {
      console.error("Camera error:", err);
      setDeviceError(
        "Camera permission was denied. Please allow camera permissions in your browser."
      );
    }
  }, [localParticipant, isCameraEnabled]);

  return {
    realParticipants,
    selectedParticipantId: selectedParticipantId || activeSpeaker?.id || "you",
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
  };
}
