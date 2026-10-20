/**
 * Extracts 1-2 letter initials from a participant name.
 * Handles "(You)" markers and special symbols cleanly.
 */
export function getInitials(name: string): string {
  const clean = name.replace(/\(.*\)/, "").trim();
  const parts = clean.split(/[\s-_]+/);
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || "U";
}

/**
 * Formats a duration in seconds into MM:SS (or H:MM:SS if >= 1 hour).
 */
export function formatTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rem = seconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }
  return `${String(minutes).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}
