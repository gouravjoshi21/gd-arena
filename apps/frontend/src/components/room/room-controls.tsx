import {
  Camera,
  CameraOff,
  FileText,
  Hand,
  Loader2,
  LogOut,
  Mic,
  MicOff,
  Play,
  Square,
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
  isHost?: boolean;
  isEnding?: boolean;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleHand: () => void;
  onOpenNotes: () => void;
  onStartDiscussion: () => void;
  onEndDiscussion?: () => void;
  onLeave: () => void;
}

export function RoomControls({
  isMicrophoneEnabled,
  isCameraEnabled,
  isHandRaised,
  roomStatus,
  isHost,
  isEnding = false,
  onToggleMic,
  onToggleCam,
  onToggleHand,
  onOpenNotes,
  onStartDiscussion,
  onEndDiscussion,
  onLeave,
}: RoomControlsProps) {
  const isDiscussionActive = roomStatus === "In Progress";

  return (
    <div className="fixed bottom-3 inset-x-0 z-40 pointer-events-none lg:static lg:bottom-auto lg:inset-auto lg:z-auto lg:pointer-events-auto flex justify-center pb-2 lg:pb-3.5 pt-1 lg:pt-2 shrink-0 w-full bg-transparent">
      <nav
        aria-label="Call controls"
        className="pointer-events-auto flex items-center gap-2 sm:gap-4 rounded-full border border-white/10 bg-[#16151a]/95 p-2 sm:p-2.5 backdrop-blur-md shadow-2xl shadow-black/80"
      >
        {/* Microphone Button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              onClick={onToggleMic}
              className={`size-11 sm:size-12 rounded-full transition-colors shadow-none ${
                isMicrophoneEnabled
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                  : "bg-[#27262e] hover:bg-[#34333d] text-zinc-300 border border-white/10"
              }`}
              aria-label={isMicrophoneEnabled ? "Mute microphone" : "Unmute microphone"}
            >
              {isMicrophoneEnabled ? (
                <Mic className="size-5" />
              ) : (
                <MicOff className="size-5" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{isMicrophoneEnabled ? "Mute Microphone" : "Unmute Microphone"}</TooltipContent>
        </Tooltip>

        {/* Camera Button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              onClick={onToggleCam}
              className={`size-11 sm:size-12 rounded-full transition-colors shadow-none ${
                isCameraEnabled
                  ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                  : "bg-[#27262e] hover:bg-[#34333d] text-zinc-300 border border-white/10"
              }`}
              aria-label={isCameraEnabled ? "Turn camera off" : "Turn camera on"}
            >
              {isCameraEnabled ? (
                <Camera className="size-5" />
              ) : (
                <CameraOff className="size-5" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{isCameraEnabled ? "Turn Camera Off" : "Turn Camera On"}</TooltipContent>
        </Tooltip>

        {/* Raise Hand Button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              onClick={onToggleHand}
              className={`size-11 sm:size-12 rounded-full transition-colors shadow-none ${
                isHandRaised
                  ? "bg-violet-600 hover:bg-violet-500 text-white"
                  : "bg-[#27262e] hover:bg-[#34333d] text-zinc-300 border border-white/10"
              }`}
              aria-label={isHandRaised ? "Lower Hand" : "Raise Hand"}
            >
              <Hand className="size-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{isHandRaised ? "Lower Hand" : "Raise Hand"}</TooltipContent>
        </Tooltip>

        {/* Notes Button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              onClick={onOpenNotes}
              className="size-11 sm:size-12 rounded-full bg-[#27262e] hover:bg-[#34333d] text-zinc-300 hover:text-white border border-white/10 shadow-none transition-colors"
              aria-label="Room Notes"
            >
              <FileText className="size-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Open Room Notes</TooltipContent>
        </Tooltip>

        {/* Start Discussion (Only Host can start GD) */}
        {!isDiscussionActive && isHost && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                onClick={onStartDiscussion}
                className="h-11 sm:h-12 px-3.5 sm:px-4 gap-1.5 sm:gap-2 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white shadow-none text-xs sm:text-sm font-medium transition-colors"
              >
                <Play className="size-4" />
                <span className="hidden min-[480px]:inline">Start GD</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Start Group Discussion Timer</TooltipContent>
          </Tooltip>
        )}

        {/* End Discussion (Only Host can end GD) */}
        {isDiscussionActive && isHost && onEndDiscussion && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                disabled={isEnding}
                onClick={onEndDiscussion}
                className="h-11 sm:h-12 px-3.5 sm:px-4 gap-1.5 sm:gap-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white shadow-none text-xs sm:text-sm font-medium transition-colors"
              >
                {isEnding ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Square className="size-4 fill-white" />
                )}
                <span className="hidden min-[480px]:inline">
                  {isEnding ? "Ending..." : "End GD"}
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>End Group Discussion & Generate Evaluation</TooltipContent>
          </Tooltip>
        )}

        {/* Leave Button: Red with door icon (LogOut), no shadow */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              onClick={onLeave}
              className="size-11 sm:size-12 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-none transition-colors"
              aria-label="Leave discussion"
            >
              <LogOut className="size-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Leave Discussion</TooltipContent>
        </Tooltip>
      </nav>
    </div>
  );
}
