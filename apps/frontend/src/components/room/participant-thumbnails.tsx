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
      className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:grid sm:w-full sm:min-w-0 sm:grid-cols-[repeat(auto-fill,minmax(110px,1fr))] sm:gap-3 sm:overflow-visible"
    >
      {/* Tile 1: You (Live Webcam if enabled, else initials placeholder) */}
      <button
        type="button"
        aria-label="Select You"
        aria-pressed={selectedParticipantId === "you"}
        onClick={() => onSelectParticipant("you")}
        className={`relative aspect-[3/2] min-w-[100px] w-[100px] sm:w-auto sm:min-w-0 shrink-0 overflow-hidden rounded-[12px] bg-[#17161b] cursor-pointer ${
          selectedParticipantId === "you"
            ? "border-2 border-violet-500 shadow-[0_0_0_1px_rgba(139,92,246,0.2)]"
            : "border border-[#3f3f46]"
        }`}
      >
        {localCameraTrack && isCameraEnabled ? (
          <VideoTrack trackRef={localCameraTrack} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          /* Camera is OFF: shadcn Avatar */
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#181622] to-[#0f0e14]">
            <Avatar className="size-9 sm:size-10 border border-violet-500/30">
              <AvatarFallback className="bg-violet-600/30 text-violet-300 font-semibold text-xs sm:text-sm">
                {getInitials(guestName)}
              </AvatarFallback>
            </Avatar>
          </div>
        )}

        <div className="absolute bottom-1 left-1 inline-flex w-fit max-w-[calc(100%-0.5rem)] items-center gap-1 rounded-md bg-black/65 px-1.5 py-0.5 text-[8px] sm:text-[9px] font-medium text-white z-10 backdrop-blur-sm">
          {isHandRaised && <Hand className="h-2.5 w-2.5 shrink-0 text-violet-300" />}
          {isMicrophoneEnabled ? (
            <AudioLines className="h-2.5 w-2.5 shrink-0 text-emerald-400 animate-pulse" />
          ) : (
            <MicOff className="h-2.5 w-2.5 shrink-0 text-violet-300" />
          )}
          <span className="truncate">You</span>
        </div>
      </button>

      {/* Remote Real Participants ONLY */}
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
            className={`relative aspect-[3/2] min-w-[100px] w-[100px] sm:w-auto sm:min-w-0 shrink-0 overflow-hidden rounded-[12px] bg-[#17161b] cursor-pointer ${
              isSelected ? "border-2 border-violet-500" : "border border-[#3f3f46]"
            }`}
          >
            {pTrack ? (
              <VideoTrack trackRef={pTrack} className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              /* Remote user's camera is OFF: shadcn Avatar */
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#181622] to-[#0f0e14]">
                <Avatar className="size-9 sm:size-10 border border-emerald-500/30">
                  <AvatarFallback className="bg-emerald-600/30 text-emerald-300 font-semibold text-xs sm:text-sm">
                    {getInitials(p.name)}
                  </AvatarFallback>
                </Avatar>
              </div>
            )}

            {p.isMuted && (
              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-black/65 text-white/80">
                <MicOff className="h-2 w-2" />
              </span>
            )}

            <div className="absolute bottom-1 left-1 inline-flex w-fit max-w-[calc(100%-0.5rem)] items-center gap-1 rounded-md bg-black/65 px-1.5 py-0.5 text-[8px] sm:text-[9px] font-medium text-white z-10 backdrop-blur-sm">
              {p.status === "Speaking" ? (
                <AudioLines className="h-2.5 w-2.5 shrink-0 text-emerald-400 animate-pulse" />
              ) : (
                <MicOff className="h-2.5 w-2.5 shrink-0 text-slate-400" />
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
        className="flex aspect-[3/2] min-w-[95px] w-[95px] sm:w-auto sm:min-w-[100px] shrink-0 flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed border-[#3f3f46] bg-[#17161b]/60 hover:bg-[#23222a] text-[#a1a1aa] hover:text-white transition cursor-pointer p-2 text-center"
      >
        {copiedLink ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4 text-violet-400" />}
        <span className="text-[10px] font-medium leading-tight">
          {copiedLink ? "Link Copied!" : "Invite Peer"}
        </span>
      </button>
    </div>
  );
}
