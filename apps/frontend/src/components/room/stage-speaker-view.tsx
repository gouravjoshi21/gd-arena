import { AudioLines, CameraOff, Maximize, Minimize } from "lucide-react";
import { VideoTrack, type TrackReference } from "@livekit/components-react";
import type { RealParticipant } from "./types";
import { getInitials } from "./utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface StageSpeakerViewProps {
  activeSpeaker: RealParticipant | undefined;
  activeSpeakerTrack: TrackReference | null;
  isSpeakerFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function StageSpeakerView({
  activeSpeaker,
  activeSpeakerTrack,
  isSpeakerFullscreen,
  onToggleFullscreen,
}: StageSpeakerViewProps) {
  return (
    <article
      id="speaker-video-card"
      className="relative aspect-video w-full overflow-hidden rounded-[12px] border border-[#3f3f46]/80 bg-[#131218]/90 shadow-xl lg:aspect-[2.4/1]"
    >
      {activeSpeakerTrack ? (
        <VideoTrack trackRef={activeSpeakerTrack} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        /* When Camera is OFF: Display shadcn Avatar placeholder */
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#181622] to-[#0f0e14] p-4">
          <Avatar className="size-16 sm:size-20 border-2 border-violet-500/40 shadow-xl">
            <AvatarFallback className="bg-violet-600/30 text-violet-300 font-bold text-xl sm:text-2xl">
              {getInitials(activeSpeaker?.name || "User")}
            </AvatarFallback>
          </Avatar>
          <div className="mt-3 flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1 text-[11px] text-white/60">
            <CameraOff className="h-3.5 w-3.5 text-white/50" />
            <span>Camera is off</span>
          </div>
        </div>
      )}

      {activeSpeaker?.isHost && (
        <div className="absolute right-3 top-3 sm:right-4 sm:top-4 z-10">
          <Badge variant="outline" className="border-white/15 bg-black/60 text-white text-[10px] sm:text-xs backdrop-blur-md">
            Host
          </Badge>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between p-3 sm:p-4">
        <div className="flex items-center gap-2 sm:gap-3 rounded-xl border border-white/10 bg-black/60 px-2.5 py-1.5 sm:px-3 sm:py-2 text-white shadow-lg backdrop-blur-md max-w-[calc(100%-48px)]">
          <span className="text-xs sm:text-sm font-semibold truncate">{activeSpeaker?.name || "Speaker"}</span>
          <span aria-label="Audio wave active" className="flex h-4 sm:h-5 items-center text-emerald-400 shrink-0">
            <AudioLines
              className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                activeSpeaker?.status === "Speaking" ? "animate-pulse text-emerald-400" : "text-slate-400"
              }`}
            />
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={isSpeakerFullscreen ? "Exit fullscreen" : "Fullscreen"}
          onClick={onToggleFullscreen}
          className="size-8 sm:size-10 rounded-xl border-white/15 bg-black/60 text-white shadow-lg backdrop-blur-md hover:bg-black/80 hover:text-white"
        >
          {isSpeakerFullscreen ? <Minimize className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> : <Maximize className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
        </Button>
      </div>
    </article>
  );
}
