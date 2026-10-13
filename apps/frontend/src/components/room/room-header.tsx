import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  Clock3,
  Copy,
  Info,
  Mic,
  Users,
  Volume2,
  Wifi,
} from "lucide-react";
import logo from "@/assets/logo.svg";
import type { RoomStatus } from "./types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface RoomHeaderProps {
  roomId: string;
  roomName?: string;
  topic?: string;
  hostName?: string;
  participantCount?: number;
  timeRemainingFormatted: string;
  roomStatus?: RoomStatus;
  copiedLink: boolean;
  onCopyLink: () => void;
}

const ROOM_GUIDELINES = [
  {
    icon: Wifi,
    text: "Ensure you have a stable internet connection for the best experience.",
  },
  {
    icon: Mic,
    text: "Keep your microphone muted until it's your turn to speak.",
  },
  {
    icon: Volume2,
    text: "Ensure your surroundings are quiet to minimize background noise.",
  },
  {
    icon: Users,
    text: "Be respectful and allow everyone an opportunity to share their views.",
  },
];

export function RoomHeader({
  roomId,
  roomName,
  topic = "Group Discussion Room",
  hostName = "John",
  timeRemainingFormatted,
  copiedLink,
  onCopyLink,
}: RoomHeaderProps) {
  const [isInfoDialogOpen, setIsInfoDialogOpen] = useState(false);

  return (
    <>
      <header className="flex items-center justify-between border-b border-white/10 bg-[#0b0a0e]/90 px-4 py-3 sm:px-6 sm:py-3.5 backdrop-blur-md shrink-0 transition-colors">
        {/* Left: Logo & Room Information */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <Link
            to="/"
            aria-label="GD Arena home"
            className="flex size-11 sm:size-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#16151a] p-2 transition-transform hover:scale-105"
          >
            <img src={logo} alt="GD Arena icon" className="size-full object-contain rounded-md" />
          </Link>

          <div className="flex flex-col min-w-0">
            {/* Top Line: Topic Name */}
            <h1 className="text-base sm:text-lg font-bold text-white tracking-tight leading-snug truncate max-w-sm sm:max-w-md md:max-w-xl">
              {topic}
            </h1>
            {/* Subtitle: Hosted by & Duration / Time Remaining only */}
            <div className="flex items-center gap-2 text-xs sm:text-sm text-zinc-400">
              <span>
                Hosted by <span className="font-medium text-zinc-200">{hostName}</span>
              </span>
              <span className="text-zinc-600">|</span>
              <span className="flex items-center gap-1.5 text-zinc-300">
                <Clock3 className="size-3.5 text-zinc-400 shrink-0" />
                <span>{timeRemainingFormatted}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Share Link & Info Guidelines Button */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {/* Share/Copy link button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onCopyLink}
                aria-label="Share room link"
                className="flex size-9 sm:size-10 items-center justify-center rounded-full border border-white/10 bg-[#16151a] text-zinc-300 hover:text-white hover:border-white/20 hover:bg-[#23222a] transition-colors"
              >
                {copiedLink ? <Check className="size-4 text-emerald-400" /> : <Copy className="size-4" />}
              </button>
            </TooltipTrigger>
            <TooltipContent>{copiedLink ? "Link copied!" : "Copy room link"}</TooltipContent>
          </Tooltip>

          {/* Info guidelines button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setIsInfoDialogOpen(true)}
                aria-label="Room guidelines"
                className="flex size-9 sm:size-10 items-center justify-center rounded-full border border-white/10 bg-[#16151a] text-zinc-300 hover:text-white hover:border-white/20 hover:bg-[#23222a] transition-colors"
              >
                <Info className="size-4 sm:size-4.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Room guidelines</TooltipContent>
          </Tooltip>
        </div>
      </header>

      {/* Room Guidelines Dialog */}
      <Dialog open={isInfoDialogOpen} onOpenChange={setIsInfoDialogOpen}>
        <DialogContent className="max-w-md border-white/10 bg-[#16151a] text-white">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Room Guidelines</DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs sm:text-sm">
              Overview and etiquette for this discussion
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs flex items-center justify-between">
              <span className="text-zinc-400">Room Code: <span className="font-mono text-violet-400 font-bold">{roomName || roomId}</span></span>
              <button
                type="button"
                onClick={onCopyLink}
                className="text-zinc-300 hover:text-white underline text-[11px]"
              >
                {copiedLink ? "Copied" : "Copy"}
              </button>
            </div>
            <ul className="space-y-3.5">
              {ROOM_GUIDELINES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <li key={idx} className="flex items-center gap-3.5">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.06] text-zinc-300">
                      <Icon className="size-4" />
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-300 leading-snug">
                      {item.text}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
