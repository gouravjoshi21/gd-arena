import {
  Camera,
  CameraOff,
  FileText,
  Hand,
  LogOut,
  Mic,
  MicOff,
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
  isHost?: boolean;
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
  isHost,
  onToggleMic,
  onToggleCam,
  onToggleHand,
  onOpenNotes,
  onStartDiscussion,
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

        {/* Start Discussion (Only Host can start GD; Non-hosts see waiting badge) */}
        {!isDiscussionActive && (
          isHost ? (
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
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-full select-none">
              <span className="size-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span className="hidden sm:inline">Waiting for host to start GD</span>
              <span className="sm:hidden">Waiting for host</span>
            </div>
          )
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
