import { useState, useEffect, useCallback } from "react";
import { livekitApi } from "@/lib/api";
import type { RoomTokenData } from "../types";

/**
 * Hook to manage LiveKit room token acquisition, guest identity, and retry lifecycle.
 */
export function useRoomToken(roomId?: string, preferredUsername?: string, enabled: boolean = true) {
  const activeRoomId = (roomId || "gd-101").trim();

  // Stable guest username persisted in localStorage
  const [guestName] = useState<string>(() => {
    if (preferredUsername?.trim()) return preferredUsername.trim();
    if (typeof window === "undefined") return "Guest-101";
    const saved = localStorage.getItem("gd_arena_guest_name");
    if (saved) return saved;
    const generated = `Guest-${Math.floor(100 + Math.random() * 900)}`;
    localStorage.setItem("gd_arena_guest_name", generated);
    return generated;
  });

  const effectiveUsername = preferredUsername?.trim() || guestName;

  const [tokenData, setTokenData] = useState<RoomTokenData | null>(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setErrorMsg(null);
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }
    let active = true;
    setIsLoading(true);
    setErrorMsg(null);

    livekitApi
      .getToken(activeRoomId, effectiveUsername)
      .then((res) => {
        if (!active) return;
        if (res.success && res.data) {
          setTokenData(res.data);
          setErrorMsg(null);
        } else {
          setErrorMsg(res.message || "Failed to obtain LiveKit token");
        }
      })
      .catch((err) => {
        if (!active) return;
        console.error("LiveKit token error:", err);
        setErrorMsg(err instanceof Error ? err.message : "Error connecting to LiveKit backend");
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [activeRoomId, effectiveUsername, refreshTrigger, enabled]);

  return {
    activeRoomId,
    guestName: effectiveUsername,
    tokenData,
    isLoading,
    errorMsg,
    refetch,
  };
}
