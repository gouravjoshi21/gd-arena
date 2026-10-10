import {
  Camera,
  FileText,
  Hand,
  Mic,
  MicOff,
  PhoneOff,
  Play,
} from "lucide-react";
import type { RoomStatus } from "./types";

interface RoomControlsProps {
  isMicrophoneEnabled: boolean;
  isCameraEnabled: boolean;
  isHandRaised: boolean;
  roomStatus: RoomStatus;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleHand: () => void;
  onOpenNotes: () => void;
  onStartDiscussion: () => void;
  onLeave: () => void;
}

export function RoomControls({
  isMicrophoneEnabled,
  isCameraEnabled,
  isHandRaised,
  roomStatus,
  onToggleMic,
  onToggleCam,
  onToggleHand,
  onOpenNotes,
  onStartDiscussion,
  onLeave,
}: RoomControlsProps) {
  const isDiscussionActive = roomStatus === "In Progress";

  return (
    <nav
      aria-label="Call controls"
      className="sticky bottom-0 z-30 mx-2 mb-2 sm:mx-5 sm:mb-4 lg:mx-6 rounded-2xl border border-white/[0.08] bg-[#0a1019]/95 p-2 sm:p-0 sm:h-[84px] shadow-2xl backdrop-blur-md relative"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full h-full gap-2 sm:px-6">
        {/* Mobile Tier 1: Start Discussion prominent button */}
        <div className="sm:hidden w-full">
          <button
            type="button"
            onClick={onStartDiscussion}
            disabled={isDiscussionActive}
            className={`flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-white shadow-md transition-all ${
              isDiscussionActive
                ? "bg-violet-900/60 text-white/70"
                : "bg-violet-700 active:scale-98 cursor-pointer"
            }`}
          >
            <Play className="h-3.5 w-3.5" />
            {isDiscussionActive ? "Discussion In Progress" : "Start Discussion"}
          </button>
        </div>

        {/* Action Buttons: Evenly spaced on mobile, grouped on desktop */}
        <div className="flex items-center justify-around sm:justify-start w-full sm:w-auto gap-2 sm:gap-8 lg:gap-12">
          {/* Mic Toggle */}
          <button
            type="button"
            aria-label="Mic"
            aria-pressed={isMicrophoneEnabled}
            onClick={onToggleMic}
            className="flex flex-col items-center gap-1 text-[10px] sm:text-[11px] text-white cursor-pointer min-w-[48px]"
          >
            <span
              className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full transition-colors ${
                isMicrophoneEnabled
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                  : "bg-white/[0.08] text-slate-200 hover:bg-white/[0.12]"
              }`}
            >
              {isMicrophoneEnabled ? <Mic className="h-4 w-4 sm:h-5 sm:w-5" /> : <MicOff className="h-4 w-4 sm:h-5 sm:w-5" />}
            </span>
            Mic
          </button>

          {/* Camera Toggle */}
          <button
            type="button"
            aria-label="Camera"
            aria-pressed={isCameraEnabled}
            onClick={onToggleCam}
            className="flex flex-col items-center gap-1 text-[10px] sm:text-[11px] text-white cursor-pointer min-w-[48px]"
          >
            <span
              className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full transition-colors ${
                isCameraEnabled
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                  : "bg-white/[0.08] text-slate-200 hover:bg-white/[0.12]"
              }`}
            >
              {isCameraEnabled ? <Camera className="h-4 w-4 sm:h-5 sm:w-5" /> : <Camera className="h-4 w-4 sm:h-5 sm:w-5 opacity-60" />}
            </span>
            Camera
          </button>

          {/* Raise Hand */}
          <button
            type="button"
            aria-label="Raise Hand"
            aria-pressed={isHandRaised}
            onClick={onToggleHand}
            className="flex flex-col items-center gap-1 text-[10px] sm:text-[11px] text-white cursor-pointer min-w-[48px]"
          >
            <span
              className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full transition-colors ${
                isHandRaised
                  ? "bg-violet-500/20 text-violet-300 border border-violet-500/40"
                  : "bg-white/[0.08] text-slate-200 hover:bg-white/[0.12]"
              }`}
            >
              <Hand className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            Hand
          </button>

          {/* Notes */}
          <button
            type="button"
            aria-label="Notes"
            onClick={onOpenNotes}
            className="flex flex-col items-center gap-1 text-[10px] sm:text-[11px] text-white cursor-pointer min-w-[48px]"
          >
            <span className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-white/[0.08] text-slate-200 hover:bg-white/[0.12] transition-colors">
              <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            Notes
          </button>

          {/* Mobile Leave Button in row */}
          <button
            type="button"
            aria-label="Leave"
            onClick={onLeave}
            className="sm:hidden flex flex-col items-center gap-1 text-[10px] text-white cursor-pointer min-w-[48px]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-600 active:scale-95 text-white">
              <PhoneOff className="h-4 w-4 fill-current" />
            </span>
            Leave
          </button>
        </div>

        {/* Desktop Center: Start Discussion Button */}
        <button
          type="button"
          onClick={onStartDiscussion}
          disabled={isDiscussionActive}
          className={`hidden sm:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-13 w-[170px] items-center justify-center gap-2 rounded-xl text-sm font-medium text-white shadow-lg transition-all ${
            isDiscussionActive
              ? "bg-violet-900/60 cursor-default opacity-80"
              : "bg-violet-700 hover:bg-violet-600 active:scale-95 cursor-pointer"
          }`}
        >
          <Play className="h-4 w-4" />
          {isDiscussionActive ? "In Progress" : "Start Discussion"}
        </button>

        {/* Desktop Right: Leave Button */}
        <button
          type="button"
          aria-label="Leave"
          onClick={onLeave}
          className="hidden sm:flex ml-auto flex-col items-center gap-1 text-[11px] text-white cursor-pointer"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600 hover:bg-red-500 active:scale-95 transition-all text-white">
            <PhoneOff className="h-5 w-5 fill-current" />
          </span>
          Leave
        </button>
      </div>
    </nav>
  );
}
