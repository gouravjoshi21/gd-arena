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
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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
      className="sticky bottom-0 z-30 mx-2 mb-2 sm:mx-5 sm:mb-4 lg:mx-6 rounded-2xl border border-[#3f3f46]/80 bg-[#131218]/95 p-2 sm:p-0 sm:h-[84px] shadow-2xl backdrop-blur-md relative"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full h-full gap-2 sm:px-6">
        {/* Mobile Tier 1: Start Discussion prominent button */}
        <div className="sm:hidden w-full">
          <Button
            type="button"
            onClick={onStartDiscussion}
            disabled={isDiscussionActive}
            className={`h-10 w-full gap-1.5 rounded-xl text-xs font-semibold text-white shadow-md ${
              isDiscussionActive
                ? "bg-violet-900/60 text-white/70"
                : "bg-violet-700 hover:bg-violet-600"
            }`}
          >
            <Play className="h-3.5 w-3.5" />
            {isDiscussionActive ? "Discussion In Progress" : "Start Discussion"}
          </Button>
        </div>

        {/* Action Buttons: Evenly spaced on mobile, grouped on desktop */}
        <div className="flex items-center justify-around sm:justify-start w-full sm:w-auto gap-2 sm:gap-8 lg:gap-12">
          {/* Mic Toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Mic"
                aria-pressed={isMicrophoneEnabled}
                onClick={onToggleMic}
                className="flex flex-col items-center gap-1 text-[10px] sm:text-[11px] text-[#fafafa] cursor-pointer min-w-[48px] outline-none"
              >
                <span
                  className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full transition-colors ${
                    isMicrophoneEnabled
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                      : "border border-[#3f3f46]/60 bg-[#17161b] text-slate-200 hover:bg-[#23222a]"
                  }`}
                >
                  {isMicrophoneEnabled ? <Mic className="h-4 w-4 sm:h-5 sm:w-5" /> : <MicOff className="h-4 w-4 sm:h-5 sm:w-5" />}
                </span>
                Mic
              </button>
            </TooltipTrigger>
            <TooltipContent>{isMicrophoneEnabled ? "Mute Microphone" : "Unmute Microphone"}</TooltipContent>
          </Tooltip>

          {/* Camera Toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Camera"
                aria-pressed={isCameraEnabled}
                onClick={onToggleCam}
                className="flex flex-col items-center gap-1 text-[10px] sm:text-[11px] text-[#fafafa] cursor-pointer min-w-[48px] outline-none"
              >
                <span
                  className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full transition-colors ${
                    isCameraEnabled
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                      : "border border-[#3f3f46]/60 bg-[#17161b] text-slate-200 hover:bg-[#23222a]"
                  }`}
                >
                  {isCameraEnabled ? <Camera className="h-4 w-4 sm:h-5 sm:w-5" /> : <Camera className="h-4 w-4 sm:h-5 sm:w-5 opacity-60" />}
                </span>
                Camera
              </button>
            </TooltipTrigger>
            <TooltipContent>{isCameraEnabled ? "Turn Camera Off" : "Turn Camera On"}</TooltipContent>
          </Tooltip>

          {/* Raise Hand */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Raise Hand"
                aria-pressed={isHandRaised}
                onClick={onToggleHand}
                className="flex flex-col items-center gap-1 text-[10px] sm:text-[11px] text-[#fafafa] cursor-pointer min-w-[48px] outline-none"
              >
                <span
                  className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full transition-colors ${
                    isHandRaised
                      ? "bg-violet-500/20 text-violet-300 border border-violet-500/40"
                      : "border border-[#3f3f46]/60 bg-[#17161b] text-slate-200 hover:bg-[#23222a]"
                  }`}
                >
                  <Hand className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
                Hand
              </button>
            </TooltipTrigger>
            <TooltipContent>{isHandRaised ? "Lower Hand" : "Raise Hand"}</TooltipContent>
          </Tooltip>

          {/* Notes */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Notes"
                onClick={onOpenNotes}
                className="flex flex-col items-center gap-1 text-[10px] sm:text-[11px] text-[#fafafa] cursor-pointer min-w-[48px] outline-none"
              >
                <span className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-[#3f3f46]/60 bg-[#17161b] text-slate-200 hover:bg-[#23222a] transition-colors">
                  <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
                Notes
              </button>
            </TooltipTrigger>
            <TooltipContent>Open Room Notes</TooltipContent>
          </Tooltip>

          {/* Mobile Leave Button in row */}
          <button
            type="button"
            aria-label="Leave"
            onClick={onLeave}
            className="sm:hidden flex flex-col items-center gap-1 text-[10px] text-white cursor-pointer min-w-[48px]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-700 active:scale-95 text-white">
              <PhoneOff className="h-4 w-4 fill-current" />
            </span>
            Leave
          </button>
        </div>

        {/* Desktop Center: Start Discussion Button with shadcn Button */}
        <Button
          type="button"
          onClick={onStartDiscussion}
          disabled={isDiscussionActive}
          className={`hidden sm:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-12 w-[170px] gap-2 rounded-xl text-sm font-medium text-white shadow-lg ${
            isDiscussionActive
              ? "bg-violet-900/60 opacity-80 cursor-default"
              : "bg-violet-700 hover:bg-violet-600 cursor-pointer"
          }`}
        >
          <Play className="h-4 w-4" />
          {isDiscussionActive ? "In Progress" : "Start Discussion"}
        </Button>

        {/* Desktop Right: Leave Button with Tooltip */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label="Leave Discussion"
              onClick={onLeave}
              className="hidden sm:flex ml-auto flex-col items-center gap-1 text-[11px] text-[#fafafa] cursor-pointer outline-none"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-700 hover:bg-rose-600 active:scale-95 transition-all text-white shadow-sm">
                <PhoneOff className="h-5 w-5 fill-current" />
              </span>
              Leave
            </button>
          </TooltipTrigger>
          <TooltipContent>Leave Discussion Room</TooltipContent>
        </Tooltip>
      </div>
    </nav>
  );
}
