import { useState, useEffect, useCallback } from "react";

/**
 * Hook to manage and synchronize fullscreen state for a given element ID.
 */
export function useFullscreen(elementId: string) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const el = document.getElementById(elementId);
      setIsFullscreen(document.fullscreenElement === el);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [elementId]);

  const toggleFullscreen = useCallback(async () => {
    const el = document.getElementById(elementId);
    if (!el) return;

    if (document.fullscreenElement === el) {
      await document.exitFullscreen();
      setIsFullscreen(false);
    } else if (el.requestFullscreen) {
      await el.requestFullscreen();
      setIsFullscreen(true);
    }
  }, [elementId]);

  return { isFullscreen, toggleFullscreen };
}
