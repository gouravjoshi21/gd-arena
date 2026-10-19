import { useEffect, useRef, useState, useCallback } from "react";
import { roomApi, type RoomParticipant } from "@/lib/api";
import { playApprovalRequestSound } from "@/lib/sound-effects";

interface UseWaitingParticipantsOptions {
  roomId: string;
  isHost?: boolean;
}

export function useWaitingParticipants({ roomId, isHost }: UseWaitingParticipantsOptions) {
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

  useEffect(() => {
    if (!roomId || !isHost) return;

    fetchWaiting();
    const interval = window.setInterval(fetchWaiting, 2500);
    return () => {
      window.clearInterval(interval);
    };
  }, [roomId, isHost, fetchWaiting]);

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
