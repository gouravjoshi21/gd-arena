import { useState, useEffect, useCallback, useMemo } from "react";
import type { RoomStatus } from "../types";
import { formatTime } from "../utils";

interface UseRoomTimerOptions {
  initialSeconds?: number;
  initialStatus?: RoomStatus;
  initialStartedAt?: number;
}

/**
 * Hook to manage room discussion status and countdown timer.
 */
export function useRoomTimer({
  initialSeconds = 1800,
  initialStatus = "Waiting",
  initialStartedAt,
}: UseRoomTimerOptions = {}) {
  const [roomStatus, setRoomStatus] = useState<RoomStatus>(initialStatus);
  const [timeRemaining, setTimeRemaining] = useState(() => {
    if (initialStatus === "In Progress" && initialStartedAt) {
      const elapsed = Math.max(0, Math.floor((Date.now() - initialStartedAt) / 1000));
      return Math.max(0, initialSeconds - elapsed);
    }
    return initialSeconds;
  });

  useEffect(() => {
    if (initialStatus === "In Progress") {
      setRoomStatus("In Progress");
      if (initialStartedAt) {
        const elapsed = Math.max(0, Math.floor((Date.now() - initialStartedAt) / 1000));
        setTimeRemaining(Math.max(0, initialSeconds - elapsed));
      }
    }
  }, [initialStatus, initialStartedAt, initialSeconds]);

  useEffect(() => {
    if (roomStatus !== "In Progress") return;

    const interval = window.setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [roomStatus]);

  const startDiscussion = useCallback((durationSeconds?: number) => {
    if (durationSeconds !== undefined) {
      setTimeRemaining(durationSeconds);
    }
    setRoomStatus("In Progress");
  }, []);

  const formattedTime = useMemo(() => formatTime(timeRemaining), [timeRemaining]);

  return {
    roomStatus,
    setRoomStatus,
    timeRemaining,
    setTimeRemaining,
    formattedTime,
    startDiscussion,
  };
}
