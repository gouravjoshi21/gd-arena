import { Link } from "react-router-dom";
import {
  Camera,
  Check,
  Clock3,
  Copy,
  Info,
  Mic,
  Share2,
  Users,
  Wifi,
} from "lucide-react";
import logo from "@/assets/logo.svg";
import type { RoomStatus } from "./types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface RoomHeaderProps {
  roomId: string;
  roomName?: string;
  topic?: string;
  participantCount: number;
  timeRemainingFormatted: string;
  roomStatus: RoomStatus;
  copiedLink: boolean;
  onCopyLink: () => void;
}

export function RoomHeader({
  roomId,
  roomName,
  topic = "Group Discussion Room",
  participantCount,
  timeRemainingFormatted,
  roomStatus,
  copiedLink,
  onCopyLink,
}: RoomHeaderProps) {
  return (
    <header className="flex flex-col gap-2 border-b border-[#3f3f46]/70 bg-[#0b0a0e]/80 backdrop-blur-md px-3 py-2.5 sm:px-4 sm:py-3 shrink-0 transition-colors">
      <div className="flex items-center justify-between gap-3">
        {/* Logo & Room Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            to="/"
            aria-label="GD Arena home"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#3f3f46] bg-[#17161b] p-1.5 shadow-sm transition-transform hover:scale-105"
          >
            <img src={logo} alt="GD Arena icon" width={22} height={22} className="h-full w-full object-contain" />
          </Link>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs sm:text-sm text-[#a1a1aa] font-medium">Room:</span>
              <span className="font-mono text-xs sm:text-sm font-bold text-violet-400 truncate max-w-[120px] sm:max-w-none">
                {roomName || roomId}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onCopyLink}
                title="Copy link to invite peers on mobile or another tab"
                className="h-6 px-2 gap-1 rounded-md border-[#3f3f46]/60 bg-[#17161b] text-[10px] sm:text-xs text-[#fafafa] hover:bg-[#23222a] hover:text-white"
              >
                {copiedLink ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                <span className="hidden min-[400px]:inline">{copiedLink ? "Copied!" : "Share Link"}</span>
              </Button>
            </div>
            <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-mono">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LiveKit Cloud Connected
            </span>
          </div>
        </div>

        {/* Right Info Guidelines Button */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onCopyLink}
            title="Share Room Link"
            className="sm:hidden size-8 rounded-lg border-[#3f3f46] bg-[#17161b] text-white/80"
          >
            <Share2 className="h-3.5 w-3.5" />
          </Button>
          <div className="group relative">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Room guidelines"
              className="size-8 sm:size-9 rounded-xl border-[#3f3f46] bg-[#17161b] text-[#fafafa] hover:bg-[#23222a] hover:text-white"
            >
              <Info className="h-3.5 w-3.5" />
            </Button>

            <div className="invisible pointer-events-none absolute right-0 top-full z-20 w-[min(20rem,calc(100vw-1.5rem))] pt-2 group-hover:visible group-hover:pointer-events-auto group-focus-within:visible group-focus-within:pointer-events-auto">
              <section className="rounded-xl border border-[#3f3f46] bg-[#111014]/95 p-4 shadow-2xl backdrop-blur-2xl text-xs space-y-2.5 text-[#fafafa]">
                <h3 className="font-semibold text-white text-sm">Room Guidelines</h3>
                <p className="text-[#a1a1aa] flex items-center gap-2">
                  <Wifi className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                  Laptop & Mobile share real audio and video via LiveKit.
                </p>
                <p className="text-[#a1a1aa] flex items-center gap-2">
                  <Camera className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                  Turn on Camera to stream your webcam to the room.
                </p>
                <p className="text-[#a1a1aa] flex items-center gap-2">
                  <Mic className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                  Turn on Mic to speak to participants in real-time.
                </p>
              </section>
            </div>
          </div>
        </div>
      </div>

      {/* Topic & Room Stats row */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] sm:text-xs text-[#a1a1aa] pt-1 border-t border-[#3f3f46]/40">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[#71717a]">Topic:</span>
          <span className="font-medium text-[#fafafa] truncate">{topic}</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1">
            <Users className="h-3 w-3 text-violet-400" />
            <span>
              {participantCount} {participantCount === 1 ? "person in room" : "people in room"}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Clock3 className="h-3 w-3 text-violet-400" />
            <span>{timeRemainingFormatted}</span>
          </div>
          <div>
            <Badge
              variant="outline"
              className={
                roomStatus === "In Progress"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-[10px]"
                  : "border-amber-500/30 bg-amber-500/10 text-[#f4d56a] text-[10px]"
              }
            >
              {roomStatus}
            </Badge>
          </div>
        </div>
      </div>
    </header>
  );
}
