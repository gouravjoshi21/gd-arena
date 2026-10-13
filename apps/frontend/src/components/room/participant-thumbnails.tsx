import { AudioLines, Check, Hand, MicOff, Share2 } from "lucide-react";
import { VideoTrack, type TrackReference } from "@livekit/components-react";
import type { RealParticipant } from "./types";
import { getInitials } from "./utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface ParticipantThumbnailsProps {
  guestName: string;
  isHandRaised: boolean;
  isMicrophoneEnabled: boolean;
  isCameraEnabled: boolean;
  localCameraTrack: TrackReference | null;
  selectedParticipantId: string;
  onSelectParticipant: (id: string) => void;
  remoteParticipants: RealParticipant[];
  getCameraTrack: (id: string) => TrackReference | null;
  copiedLink: boolean;
  onCopyLink: () => void;
}

export function ParticipantThumbnails({
  guestName,
  isHandRaised,
  isMicrophoneEnabled,
  isCameraEnabled,
  localCameraTrack,
  selectedParticipantId,
  onSelectParticipant,
  remoteParticipants,
  getCameraTrack,
  copiedLink,
  onCopyLink,
}: ParticipantThumbnailsProps) {
  return (
    <div
      aria-label="Participants thumbnails"
      className="flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] sm:grid sm:w-full sm:min-w-0 sm:grid-cols-[repeat(auto-fill,minmax(110px,1fr))] sm:gap-3 sm:overflow-visible"
    >
      {/* Tile 1: You (Live Webcam if enabled, else initials placeholder) */}
      <button
        type="button"
        aria-label="Select You"
        aria-pressed={selectedParticipantId === "you"}
        onClick={() => onSelectParticipant("you")}
        className={`relative aspect-[3/2] min-w-[100px] w-[100px] sm:w-auto sm:min-w-0 shrink-0 overflow-hidden rounded-xl bg-[#16151a] cursor-pointer transition-all ${
          selectedParticipantId === "you"
            ? "border-2 border-indigo-500 shadow-md shadow-indigo-500/20"
            : "border border-white/10 hover:border-white/20"
        }`}
      >
        {localCameraTrack && isCameraEnabled ? (
          <VideoTrack trackRef={localCameraTrack} className="absolute inset-0 h-full w-full object-cover scale-x-[-1]" />
        ) : (
          /* Camera is OFF: Avatar placeholder */
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[linear-gradient(160deg,#17161d_12%,#2f1d3c_100%)]">
            <Avatar className="size-9 sm:size-10 border border-white/20">
              <AvatarFallback className="bg-violet-600/35 text-violet-200 font-semibold text-xs sm:text-sm">
                {getInitials(guestName)}
              </AvatarFallback>
            </Avatar>
          </div>
        )}

        <div className="absolute bottom-1 left-1 inline-flex w-fit max-w-[calc(100%-0.5rem)] items-center gap-1 rounded-md bg-[#16151a]/90 border border-white/10 px-1.5 py-0.5 text-[8px] sm:text-[9px] font-medium text-white z-10 backdrop-blur-sm">
          {isHandRaised && <Hand className="h-2.5 w-2.5 shrink-0 text-violet-300" />}
          {isMicrophoneEnabled ? (
            <AudioLines className="h-2.5 w-2.5 shrink-0 text-emerald-400 animate-pulse" />
          ) : (
            <MicOff className="h-2.5 w-2.5 shrink-0 text-zinc-400" />
          )}
          <span className="truncate">You</span>
        </div>
      </button>

      {/* Remote Real Participants */}
      {remoteParticipants.map((p) => {
        const pTrack = getCameraTrack(p.id);
        const isSelected = selectedParticipantId === p.id;

        return (
          <button
            key={p.id}
            type="button"
            aria-label={`Select ${p.name}`}
            aria-pressed={isSelected}
            onClick={() => onSelectParticipant(p.id)}
            className={`relative aspect-[3/2] min-w-[100px] w-[100px] sm:w-auto sm:min-w-0 shrink-0 overflow-hidden rounded-xl bg-[#16151a] cursor-pointer transition-all ${
              isSelected
                ? "border-2 border-indigo-500 shadow-md shadow-indigo-500/20"
                : "border border-white/10 hover:border-white/20"
            }`}
          >
            {pTrack ? (
              <VideoTrack trackRef={pTrack} className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              /* Remote user's camera is OFF */
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[linear-gradient(160deg,#17161d_12%,#2f1d3c_100%)]">
                <Avatar className="size-9 sm:size-10 border border-white/20">
                  <AvatarFallback className="bg-emerald-600/35 text-emerald-200 font-semibold text-xs sm:text-sm">
                    {getInitials(p.name)}
                  </AvatarFallback>
                </Avatar>
              </div>
            )}

            {p.handRaised && (
              <span className="absolute top-1 left-1 z-10 flex h-4 w-4 items-center justify-center rounded-full bg-violet-600 text-white shadow-md animate-bounce" title={`${p.name} raised hand`}>
                <Hand className="h-2.5 w-2.5" />
              </span>
            )}

            {p.isMuted && (
              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-black/70 text-zinc-300">
                <MicOff className="h-2 w-2" />
              </span>
            )}

            <div className="absolute bottom-1 left-1 inline-flex w-fit max-w-[calc(100%-0.5rem)] items-center gap-1 rounded-md bg-[#16151a]/90 border border-white/10 px-1.5 py-0.5 text-[8px] sm:text-[9px] font-medium text-white z-10 backdrop-blur-sm">
              {p.handRaised && <Hand className="h-2.5 w-2.5 shrink-0 text-violet-300" />}
              {p.status === "Speaking" ? (
                <AudioLines className="h-2.5 w-2.5 shrink-0 text-emerald-400 animate-pulse" />
              ) : (
                <MicOff className="h-2.5 w-2.5 shrink-0 text-zinc-400" />
              )}
              <span className="truncate">{p.name}</span>
            </div>
          </button>
        );
      })}

      {/* Quick Invite tile */}
      <button
        type="button"
        onClick={onCopyLink}
        title="Copy room link to invite peers on mobile or another tab"
        className="flex aspect-[3/2] min-w-[95px] w-[95px] sm:w-auto sm:min-w-[100px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-white/15 bg-[#16151a]/60 hover:bg-[#23222a] text-zinc-400 hover:text-white transition cursor-pointer p-2 text-center"
      >
        {copiedLink ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4 text-indigo-400" />}
        <span className="text-[10px] font-medium leading-tight">
          {copiedLink ? "Link Copied!" : "Invite Peer"}
        </span>
      </button>
    </div>
  );
}
