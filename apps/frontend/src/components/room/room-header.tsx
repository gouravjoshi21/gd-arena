import { useState } from "react";
import { Link } from "react-router-dom";
import {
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

interface RoomHeaderProps {
  roomId: string;
  topic?: string;
  topicDescription?: string;
  hostName?: string;
  participantCount?: number;
  roomStatus?: RoomStatus;
  copiedCode: boolean;
  onCopyCode: () => void;
  isGuidelinesOpen?: boolean;
  onGuidelinesOpenChange?: (open: boolean) => void;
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
  topic = "Group Discussion Room",
  topicDescription,
  hostName = "John",
  participantCount = 1,
  roomStatus,
  copiedCode,
  onCopyCode,
  isGuidelinesOpen,
  onGuidelinesOpenChange,
}: RoomHeaderProps) {
  const [internalInfoOpen, setInternalInfoOpen] = useState(false);
  const [isTopicDialogOpen, setIsTopicDialogOpen] = useState(false);
  const isDialogOpen = isGuidelinesOpen !== undefined ? isGuidelinesOpen : internalInfoOpen;
  const setDialogOpen = onGuidelinesOpenChange || setInternalInfoOpen;

  const isDiscussionActive = roomStatus === "In Progress";

  return (
    <>
      <header className="border-b border-white/10 bg-[#0b0a0e]/95 px-3.5 py-2.5 sm:px-6 sm:py-3 backdrop-blur-md shrink-0 transition-colors">
        {/* Row 1: Unboxed Bigger Logo, Title & Participant Pill */}
        <div className="flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {/* Logo without box/border, made bigger */}
            <Link
              to="/"
              aria-label="GD Arena home"
              className="shrink-0 transition-transform hover:scale-105"
            >
              <img src={logo} alt="GD Arena logo" className="h-8 sm:h-9 w-auto object-contain" />
            </Link>

            <div className="flex items-baseline gap-2 min-w-0">
              {/* Heading made bigger */}
              <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                Discussion Room
              </h1>
              <span className="text-[11px] text-zinc-400 hidden sm:inline">
                (Hosted by <span className="text-zinc-200 font-medium">{hostName}</span>)
              </span>
            </div>
          </div>

          {/* Right: Participant Count Badge */}
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-white/10 bg-white/[0.05] text-xs font-semibold text-zinc-200 shrink-0"
            title={`${participantCount} people in room`}
          >
            <Users className="size-3.5 text-violet-400" />
            <span>{participantCount}</span>
          </div>
        </div>

        {/* Row 2: Topic in vibrant purple/violet — Clickable for full details popup */}
        <button
          type="button"
          onClick={() => setIsTopicDialogOpen(true)}
          className="mt-1.5 flex items-center gap-1.5 text-xs sm:text-sm min-w-0 text-left group cursor-pointer w-fit max-w-full"
          title="Click to view full topic details"
        >
          <span className="font-semibold text-violet-400 shrink-0">Topic:</span>
          <span className="text-zinc-200 font-medium truncate group-hover:text-white group-hover:underline">
            {topic}
          </span>
          <span className="text-[10px] text-zinc-500 group-hover:text-violet-300 ml-1 transition-colors shrink-0">
            (details)
          </span>
        </button>
      </header>

      {/* Topic Details Dialog — Guaranteed side margins on mobile */}
      <Dialog open={isTopicDialogOpen} onOpenChange={setIsTopicDialogOpen}>
        <DialogContent className="w-[calc(100vw-3rem)] max-w-[calc(100vw-3rem)] sm:w-full sm:max-w-lg p-5 sm:p-6 border border-white/10 bg-[#16151a] text-white rounded-2xl shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
              <span className="size-2 rounded-full bg-violet-400 shrink-0" />
              Discussion Topic Details
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs">
              Full overview of the topic for this discussion session
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="rounded-2xl border border-violet-500/25 bg-violet-500/10 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-violet-300 mb-1">
                Topic Title
              </div>
              <p className="text-sm sm:text-base font-semibold text-white leading-snug">{topic}</p>
            </div>

            {topicDescription && topicDescription !== topic && (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Detailed Description
                </div>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                  {topicDescription}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-2.5">
                <span className="text-zinc-400 block text-[11px]">Host</span>
                <span className="font-semibold text-white">{hostName}</span>
              </div>
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-2.5">
                <span className="text-zinc-400 block text-[11px]">Room Code</span>
                <span className="font-mono font-bold text-violet-300">#{roomId}</span>
              </div>
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-2.5 col-span-2 sm:col-span-1">
                <span className="text-zinc-400 block text-[11px]">Status</span>
                <span className="font-semibold text-emerald-400">
                  {isDiscussionActive ? "In Progress" : "Waiting for Host"}
                </span>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Room Guidelines Dialog — Guaranteed side margins on mobile */}
      <Dialog open={isDialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-[calc(100vw-3rem)] max-w-[calc(100vw-3rem)] sm:w-full sm:max-w-md p-5 sm:p-6 border border-white/10 bg-[#16151a] text-white rounded-2xl shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Room Guidelines</DialogTitle>
            <DialogDescription className="text-zinc-400 text-xs sm:text-sm">
              Overview and etiquette for this discussion
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs flex items-center justify-between">
              <span className="text-zinc-400">Room Code: <span className="font-mono text-violet-400 font-bold">{roomId}</span></span>
              <button
                type="button"
                onClick={onCopyCode}
                className="text-zinc-300 hover:text-white underline text-[11px]"
              >
                {copiedCode ? "Copied" : "Copy"}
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
