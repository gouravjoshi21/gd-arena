import { AudioLines, CameraOff, Hand, Maximize, Minimize } from "lucide-react";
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
  activeCaption?: { speakerName: string; text: string; timestamp: number } | null;
}

export function StageSpeakerView({
  activeSpeaker,
  activeSpeakerTrack,
  isSpeakerFullscreen,
  onToggleFullscreen,
  activeCaption,
}: StageSpeakerViewProps) {
  return (
    <article
      id="speaker-video-card"
      className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-[#141318]/90 shadow-2xl lg:aspect-auto lg:w-full lg:h-full lg:min-h-0"
    >
      {activeSpeakerTrack ? (
        <VideoTrack trackRef={activeSpeakerTrack} className="absolute inset-0 h-full w-full object-contain" />
      ) : (
        /* When Camera is OFF: Display Avatar placeholder with matching theme gradient */
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[linear-gradient(160deg,#17161d_12%,#2f1d3c_100%)] p-4">
          <Avatar className="size-16 sm:size-20 border-2 border-white/20 shadow-xl">
            <AvatarFallback className="bg-violet-600/35 text-violet-200 font-bold text-xl sm:text-2xl">
              {getInitials(activeSpeaker?.name || "User")}
            </AvatarFallback>
          </Avatar>
          <div className="mt-3 flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1 text-[11px] text-zinc-400">
            <CameraOff className="size-3.5 text-zinc-400" />
            <span>Camera is off</span>
          </div>
        </div>
      )}

      {/* Top right badges: Host and/or Hand Raised */}
      <div className="absolute right-3 top-3 sm:right-4 sm:top-4 z-10 flex items-center gap-2">
        {activeSpeaker?.handRaised && (
          <Badge className="border-none bg-violet-600 text-white text-[10px] sm:text-xs backdrop-blur-md px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-lg animate-bounce">
            <Hand className="size-3" />
            <span>Hand Raised</span>
          </Badge>
        )}
        {activeSpeaker?.isHost && (
          <Badge
            variant="outline"
            className="border-white/10 bg-[#16151a]/90 text-white text-[10px] sm:text-xs backdrop-blur-md px-2.5 py-0.5 rounded-full"
          >
            Host
          </Badge>
        )}
      </div>

      {/* Real-time AI Live Subtitles / Closed Captions */}
      {activeCaption && activeCaption.text && (
        <div className="absolute inset-x-3 bottom-14 sm:bottom-16 z-20 flex justify-center pointer-events-none px-2">
          <div className="max-w-xl rounded-xl border border-white/15 bg-black/80 px-3.5 py-1.5 sm:px-4 sm:py-2 text-center text-xs sm:text-sm text-white shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-200">
            <span className="font-semibold text-violet-300 mr-2 text-[11px] sm:text-xs uppercase tracking-wider">
              {activeCaption.speakerName}:
            </span>
            <span className="text-zinc-100 font-normal">"{activeCaption.text}"</span>
          </div>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between p-3 sm:p-4">
        <div className="flex items-center gap-2 sm:gap-3 rounded-xl border border-white/10 bg-[#16151a]/90 px-3 py-1.5 sm:px-3.5 sm:py-2 text-white shadow-lg backdrop-blur-md max-w-[calc(100%-52px)]">
          <span className="text-xs sm:text-sm font-semibold truncate">{activeSpeaker?.name || "Speaker"}</span>
          {activeSpeaker?.handRaised && (
            <Hand className="size-3.5 text-violet-400 shrink-0" />
          )}
          <span aria-label="Audio wave active" className="flex h-4 sm:h-5 items-center text-emerald-400 shrink-0">
            <AudioLines
              className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                activeSpeaker?.status === "Speaking" ? "animate-pulse text-emerald-400" : "text-zinc-500"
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
          className="size-9 sm:size-10 rounded-xl border-white/10 bg-[#16151a]/90 text-zinc-300 hover:text-white shadow-lg backdrop-blur-md hover:bg-[#23222a] transition-colors"
        >
          {isSpeakerFullscreen ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
        </Button>
      </div>
    </article>
  );
}
