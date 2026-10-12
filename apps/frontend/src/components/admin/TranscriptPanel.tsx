import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { X } from "lucide-react";
import { AdminRoom, AdminTranscript } from "@/lib/api";

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

interface TranscriptPanelProps {
  room: AdminRoom;
  token: string | undefined;
  onClose: () => void;
}

function formatMs(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function TranscriptPanel({ room, token, onClose }: TranscriptPanelProps) {
  const [transcripts, setTranscripts] = useState<AdminTranscript[]>([]);
  const [loading, setLoading] = useState(true);
  const [done, setDone] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const isLive = room.status === "ACTIVE";

    if (isLive) {
      // Use fetch-based SSE so we can send the Authorization header
      const controller = new AbortController();
      abortRef.current = controller;

      const url = `${API_BASE_URL}/admin/rooms/${room.code}/transcripts/stream`;
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;

      fetch(url, { signal: controller.signal, headers })
        .then((response) => {
          if (!response.ok || !response.body) {
            setLoading(false);
            return;
          }
          setLoading(false);
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          function readChunk() {
            reader
              .read()
              .then(({ done: streamDone, value }) => {
                if (streamDone) return;
                buffer += decoder.decode(value, { stream: true });
                const parts = buffer.split("\n\n");
                buffer = parts.pop() || "";
                for (const part of parts) {
                  const lines = part.split("\n");
                  let eventType = "message";
                  let dataStr = "";
                  for (const line of lines) {
                    if (line.startsWith("event: ")) eventType = line.slice(7).trim();
                    if (line.startsWith("data: ")) dataStr = line.slice(6).trim();
                  }
                  if (!dataStr) continue;
                  try {
                    const payload = JSON.parse(dataStr);
                    if (eventType === "snapshot") {
                      setTranscripts(payload.transcripts || []);
                    } else if (eventType === "transcript") {
                      setTranscripts((prev) => [
                        ...prev,
                        ...(payload.transcripts || []),
                      ]);
                    } else if (eventType === "done") {
                      setDone(true);
                      reader.cancel();
                      return;
                    }
                  } catch {
                    // ignore JSON parse errors
                  }
                }
                readChunk();
              })
              .catch(() => { });
          }
          readChunk();
        })
        .catch(() => setLoading(false));

      return () => {
        controller.abort();
      };
    } else {
      // One-shot fetch for completed / canceled rooms
      const headers: Record<string, string> = {};
      if (token) headers["Authorization"] = `Bearer ${token}`;
      fetch(`${API_BASE_URL}/admin/rooms/${room.code}/transcripts`, { headers })
        .then((r) => r.json())
        .then((data) => {
          if (data.success && data.data) setTranscripts(data.data.transcripts || []);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [room.code, room.status, token]);

  // Auto-scroll to bottom when new transcripts arrive (live sessions only)
  useEffect(() => {
    if (room.status === "ACTIVE" && !done) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [transcripts, room.status, done]);

  const isLive = room.status === "ACTIVE" && !done;

  return (
    // Overlay backdrop
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      {/* Panel */}
      <div className="relative z-10 w-full max-w-lg h-full bg-card border-l border-border flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold truncate">{room.name}</span>
            {isLive && (
              <Badge className="bg-red-500/20 text-red-400 border-red-500/30 shrink-0">
                LIVE
              </Badge>
            )}
            {done && (
              <Badge variant="secondary" className="shrink-0">
                Ended
              </Badge>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="shrink-0"
            aria-label="Close transcript panel"
          >
            <X size={18} />
          </Button>
        </div>
        <p className="px-4 py-2 text-sm text-muted-foreground border-b border-border shrink-0 line-clamp-1">
          {room.topic}
        </p>

        {/* Transcript list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading && (
            <p className="text-muted-foreground text-sm">Loading transcripts...</p>
          )}
          {!loading && transcripts.length === 0 && (
            <p className="text-muted-foreground text-sm">No transcripts yet.</p>
          )}
          {transcripts.map((t) => (
            <div key={t.id} className="space-y-0.5">
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-medium text-foreground">
                  {t.participant.user.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatMs(t.startMs)}
                </span>
              </div>
              <p className="text-sm text-foreground/90 leading-relaxed">{t.text}</p>
              <Separator className="mt-2" />
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  );
}
