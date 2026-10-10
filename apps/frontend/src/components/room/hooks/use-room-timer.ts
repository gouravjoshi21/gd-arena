import { useState, useEffect, useCallback, useMemo } from "react";
import type { RoomStatus } from "../types";
import { formatTime } from "../utils";

interface UseRoomTimerOptions {
  initialSeconds?: number;
  initialStatus?: RoomStatus;
}

/**
 * Hook to manage room discussion status and countdown timer.
 */
export function useRoomTimer({
  initialSeconds = 4854,
  initialStatus = "Waiting",
}: UseRoomTimerOptions = {}) {
  const [roomStatus, setRoomStatus] = useState<RoomStatus>(initialStatus);
  const [timeRemaining, setTimeRemaining] = useState(initialSeconds);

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
