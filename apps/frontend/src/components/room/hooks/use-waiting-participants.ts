import { useEffect, useRef, useState, useCallback } from "react";
import { RoomEvent, type Room } from "livekit-client";
import { roomApi, type RoomParticipant } from "@/lib/api";
import { playApprovalRequestSound } from "@/lib/sound-effects";

interface UseWaitingParticipantsOptions {
  roomId: string;
  isHost?: boolean;
  room?: Room;
}

export function useWaitingParticipants({ roomId, isHost, room }: UseWaitingParticipantsOptions) {
  const [waitingParticipants, setWaitingParticipants] = useState<RoomParticipant[]>([]);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const prevWaitingCountRef = useRef<number>(0);

  const fetchWaiting = useCallback(async () => {
    if (!roomId || !isHost) return;
    const token = localStorage.getItem("accessToken");
    if (!token) return;

    try {
      const res = await roomApi.getWaitingParticipants(roomId, token);
      if (res.success && res.data?.participants) {
        const newParticipants = res.data.participants;
        if (newParticipants.length > prevWaitingCountRef.current) {
          playApprovalRequestSound();
        }
        prevWaitingCountRef.current = newParticipants.length;
        setWaitingParticipants(newParticipants);
      }
    } catch {
      // Ignored if non-host or network error
    }
  }, [roomId, isHost]);

  // Initial fetch when host mounts the room (run once, no repeated polling interval)
  useEffect(() => {
    if (!roomId || !isHost) return;
    fetchWaiting();

    // Re-check once if host refocuses the tab after being away
    const onFocus = () => {
      fetchWaiting();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
    };
  }, [roomId, isHost, fetchWaiting]);

  // Real-time LiveKit push events when participants join or leave waiting room
  useEffect(() => {
    if (!room || !isHost) return;

    const handleDataReceived = (payload: Uint8Array) => {
      try {
        const text = new TextDecoder().decode(payload);
        const data = JSON.parse(text);

        if (data.type === "WAITING_PARTICIPANT_JOINED" && data.participant) {
          setWaitingParticipants((prev) => {
            const exists = prev.some((p) => p.id === data.participant.id);
            if (exists) return prev;
            playApprovalRequestSound();
            prevWaitingCountRef.current = prev.length + 1;
            return [...prev, data.participant];
          });
        } else if (data.type === "WAITING_PARTICIPANT_REVIEWED" && data.participantId) {
          setWaitingParticipants((prev) =>
            prev.filter((p) => p.id !== data.participantId)
          );
          prevWaitingCountRef.current = Math.max(0, prevWaitingCountRef.current - 1);
        }
      } catch {
        // Non-JSON or other custom data channel messages
      }
    };

    room.on(RoomEvent.DataReceived, handleDataReceived);
    return () => {
      room.off(RoomEvent.DataReceived, handleDataReceived);
    };
  }, [room, isHost]);

  const handleReview = useCallback(
    async (participantId: number, action: "approve" | "reject") => {
      if (!roomId) return;
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      setReviewingId(participantId);
      setActionError(null);
      try {
        const res = await roomApi.reviewParticipant(roomId, participantId, action, token);
        if (res.success) {
          setWaitingParticipants((prev) => prev.filter((p) => p.id !== participantId));
          prevWaitingCountRef.current = Math.max(0, prevWaitingCountRef.current - 1);
        } else {
          setActionError(res.message || "Failed to update participant status.");
        }
      } catch (err) {
        setActionError(err instanceof Error ? err.message : "Failed to review participant.");
      } finally {
        setReviewingId(null);
      }
    },
    [roomId]
  );

  return {
    waitingParticipants,
    reviewingId,
    actionError,
    setActionError,
    handleReview,
    refetchWaiting: fetchWaiting,
  };
}
