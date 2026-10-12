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
  topic = "Should AI replace human teachers?",
  participantCount,
  timeRemainingFormatted,
  roomStatus,
  copiedLink,
  onCopyLink,
}: RoomHeaderProps) {
  return (
    <header className="flex flex-col gap-2 border-b border-white/10 bg-[#070d18] px-3 py-2.5 sm:px-4 sm:py-3 shrink-0">
      <div className="flex items-center justify-between gap-3">
        {/* Logo & Room Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            to="/"
            aria-label="GD Arena home"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#f4f4f5] p-1.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.16)] transition-transform hover:scale-105"
          >
            <img src={logo} alt="GD Arena icon" width={22} height={22} className="h-full w-full object-contain" />
          </Link>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs sm:text-sm text-white/70 font-medium">Room:</span>
              <span className="font-mono text-xs sm:text-sm font-bold text-violet-400 truncate max-w-[120px] sm:max-w-none">
                {roomName || roomId}
              </span>
              <button
                type="button"
                onClick={onCopyLink}
                title="Copy link to invite peers on mobile or another tab"
                className="flex items-center gap-1 rounded-md bg-white/[0.08] px-2 py-0.5 text-[10px] sm:text-xs text-slate-300 hover:bg-white/[0.15] hover:text-white transition cursor-pointer shrink-0"
              >
                {copiedLink ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                <span className="hidden min-[400px]:inline">{copiedLink ? "Copied!" : "Share Link"}</span>
              </button>
            </div>
            <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-mono">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LiveKit Cloud Connected
            </span>
          </div>
        </div>

        {/* Right Info Guidelines Button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCopyLink}
            title="Share Room Link"
            className="sm:hidden flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-white/80"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
          <div className="group relative">
            <button
              type="button"
              aria-label="Room guidelines"
              className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/80 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
            >
              <Info className="h-3.5 w-3.5" />
            </button>

            <div className="invisible pointer-events-none absolute right-0 top-full z-20 w-[min(20rem,calc(100vw-1.5rem))] pt-2 group-hover:visible group-hover:pointer-events-auto group-focus-within:visible group-focus-within:pointer-events-auto">
              <section className="rounded-xl border border-white/20 bg-[#0c121d]/95 p-4 shadow-2xl backdrop-blur-2xl text-xs space-y-2.5">
                <h3 className="font-semibold text-white text-sm">Room Guidelines</h3>
                <p className="text-white/80 flex items-center gap-2">
                  <Wifi className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                  Laptop & Mobile share real audio and video via LiveKit.
                </p>
                <p className="text-white/80 flex items-center gap-2">
                  <Camera className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                  Turn on Camera to stream your webcam to the room.
                </p>
                <p className="text-white/80 flex items-center gap-2">
                  <Mic className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                  Turn on Mic to speak to participants in real-time.
                </p>
              </section>
            </div>
          </div>
        </div>
      </div>

      {/* Topic & Room Stats row */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] sm:text-xs text-white/75 pt-1 border-t border-white/[0.06]">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-white/60">Topic:</span>
          <span className="font-medium text-white/95 truncate">{topic}</span>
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
          <div className="flex items-center gap-1">
            <span className={`font-semibold ${roomStatus === "In Progress" ? "text-emerald-400" : "text-[#f4d56a]"}`}>
              {roomStatus}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
