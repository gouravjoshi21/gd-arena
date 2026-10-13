import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Check,
  Ellipsis,
  Hand,
  Loader2,
  MicOff,
  UserCheck,
  UsersRound,
  X,
} from "lucide-react";
import type { RealParticipant } from "./types";
import { getInitials } from "./utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { roomApi, type RoomParticipant } from "@/lib/api";
import { playApprovalRequestSound } from "@/lib/sound-effects";

interface ParticipantListSidebarProps {
  participants: RealParticipant[];
  selectedParticipantId: string;
  onSelectParticipant: (id: string) => void;
  roomId?: string;
  isHost?: boolean;
}

export function ParticipantListSidebar({
  participants,
  selectedParticipantId,
  onSelectParticipant,
  roomId,
  isHost,
}: ParticipantListSidebarProps) {
  const [waitingParticipants, setWaitingParticipants] = useState<RoomParticipant[]>([]);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const prevWaitingCountRef = useRef<number>(0);

  useEffect(() => {
    if (!roomId || !isHost) return;
    const token = localStorage.getItem("accessToken");
    if (!token) return;

    let isSubscribed = true;
    const fetchWaiting = async () => {
      try {
        const res = await roomApi.getWaitingParticipants(roomId, token);
        if (isSubscribed && res.success && res.data?.participants) {
          const newParticipants = res.data.participants;
          if (newParticipants.length > prevWaitingCountRef.current) {
            playApprovalRequestSound();
          }
          prevWaitingCountRef.current = newParticipants.length;
          setWaitingParticipants(newParticipants);
        }
      } catch {
        // Ignored if user is not host or network error
      }
    };

    fetchWaiting();
    const interval = window.setInterval(fetchWaiting, 4000);
    return () => {
      isSubscribed = false;
      window.clearInterval(interval);
    };
  }, [roomId, isHost]);

  const handleReview = async (participantId: number, action: "approve" | "reject") => {
    if (!roomId) return;
    const token = localStorage.getItem("accessToken");
    if (!token) return;

    setReviewingId(participantId);
    try {
      const res = await roomApi.reviewParticipant(roomId, participantId, action, token);
      if (res.success) {
        setWaitingParticipants((prev) => prev.filter((p) => p.id !== participantId));
      }
    } finally {
      setReviewingId(null);
    }
  };
  return (
    <Card className="min-h-[220px] lg:min-h-0 flex flex-col shrink-0 border-white/10 bg-[#141318]/90 shadow-2xl backdrop-blur-md rounded-2xl p-0">
      <CardHeader className="p-3.5 sm:p-4 pb-2.5 shrink-0 space-y-1">
        <div className="flex items-center justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <UsersRound className="size-4 shrink-0 text-zinc-300" />
            <CardTitle className="truncate text-xs sm:text-sm font-bold text-white tracking-tight">
              People in Room ({participants.length})
            </CardTitle>
          </div>
          {isHost && (
            <Badge variant="outline" className="border-violet-500/30 bg-violet-500/10 text-violet-300 text-[10px] px-2 py-0.5">
              Host View
            </Badge>
          )}
        </div>
        <p className="text-[11px] text-zinc-400 pb-1.5 border-b border-white/10">
          {isHost ? "Review waiting requests and manage active participants." : "Active participants in this discussion."}
        </p>
      </CardHeader>

      <CardContent className="flex-1 p-0 px-3 sm:px-4 pb-3 min-h-0 flex flex-col">
        {/* Waiting queue for host review */}
        {isHost && waitingParticipants.length > 0 && (
          <div className="mb-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 shrink-0">
            <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-amber-500/20">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <UserCheck className="size-3.5" />
                <span>Waiting for Approval</span>
              </div>
              <Badge className="bg-amber-500/20 text-amber-300 border-none text-[10px] px-1.5 py-0 font-mono">
                {waitingParticipants.length}
              </Badge>
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {waitingParticipants.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-black/40 p-1.5 border border-white/5"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <Avatar className="size-6 text-[10px] border border-amber-500/30">
                      <AvatarFallback className="bg-amber-600/30 text-amber-200 text-[10px]">
                        {getInitials(p.user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs text-zinc-200 font-medium truncate max-w-[90px] sm:max-w-[110px]">
                      {p.user.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={reviewingId === p.id}
                      onClick={() => handleReview(p.id, "approve")}
                      className="size-6 rounded-md bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/30 hover:text-white cursor-pointer"
                      title="Approve participant"
                      aria-label={`Approve ${p.user.name}`}
                    >
                      {reviewingId === p.id ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : (
                        <Check className="size-3" />
                      )}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={reviewingId === p.id}
                      onClick={() => handleReview(p.id, "reject")}
                      className="size-6 rounded-md bg-rose-500/15 text-rose-300 hover:bg-rose-500/30 hover:text-white cursor-pointer"
                      title="Decline participant"
                      aria-label={`Decline ${p.user.name}`}
                    >
                      <X className="size-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <ScrollArea className="flex-1 h-full max-h-[calc(100vh-280px)] pr-2">
          <ul aria-label="Participants list" className="space-y-1">
            {participants.map((participant) => (
              <li
                key={participant.id}
                className="relative flex h-[58px] items-center gap-2.5 border-b border-white/[0.06] last:border-0"
              >
                <button
                  type="button"
                  aria-label={`Select ${participant.name}`}
                  aria-pressed={selectedParticipantId === participant.id}
                  onClick={() => onSelectParticipant(participant.id)}
                  className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-xl text-left p-1.5 transition-colors cursor-pointer ${
                    selectedParticipantId === participant.id
                      ? "bg-white/[0.08]"
                      : "hover:bg-white/[0.04]"
                  }`}
                >
                  {/* Avatar */}
                  <div className="relative">
                    <Avatar className="size-8 sm:size-9 border border-white/20">
                      <AvatarFallback className="bg-violet-600/35 text-violet-200 font-semibold text-xs">
                        {getInitials(participant.name)}
                      </AvatarFallback>
                    </Avatar>
                    {participant.status === "Speaking" ? (
                      <span className="absolute bottom-0 right-0 size-2 rounded-full border border-[#141318] bg-violet-400 animate-pulse" />
                    ) : (
                      <span className="absolute bottom-0 right-0 size-2 rounded-full border border-[#141318] bg-emerald-400" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-white flex items-center gap-1.5">
                      <span className="truncate">{participant.name}</span>
                      {participant.isLocal && (
                        <Badge variant="secondary" className="px-1.5 py-0 text-[8px] font-mono bg-violet-500/20 text-violet-300 border-none rounded">
                          You
                        </Badge>
                      )}
                      {!participant.isLocal && (
                        <Badge variant="secondary" className="px-1.5 py-0 text-[8px] font-mono bg-emerald-500/20 text-emerald-400 border-none rounded shrink-0">
                          LIVE
                        </Badge>
                      )}
                    </div>
                    <div
                      className={`text-[10px] ${
                        participant.status === "Speaking"
                          ? "text-emerald-400 font-medium"
                          : "text-zinc-400"
                      }`}
                    >
                      {participant.status}
                    </div>
                  </div>
                </button>

                {participant.isHost && (
                  <Badge variant="outline" className="border-violet-500/30 bg-violet-500/10 text-violet-300 text-[9px] px-1.5 py-0.5 rounded-full">
                    Host
                  </Badge>
                )}

                {participant.handRaised && (
                  <Hand aria-label="Hand raised" className="size-3.5 shrink-0 text-violet-400" />
                )}

                {participant.isMuted ? (
                  <MicOff className="size-3.5 shrink-0 text-zinc-500" />
                ) : (
                  <AudioLines
                    className={`size-4 shrink-0 ${
                      participant.status === "Speaking"
                        ? "text-emerald-400 animate-pulse"
                        : "text-emerald-400/80"
                    }`}
                  />
                )}

                {!participant.isLocal && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-zinc-400 hover:text-white hover:bg-white/10"
                        aria-label={`Options for ${participant.name}`}
                      >
                        <Ellipsis className="size-3.5 rotate-90" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-36 border-white/10 bg-[#16151a] text-white">
                      <DropdownMenuItem
                        onClick={() => onSelectParticipant(participant.id)}
                        className="text-xs cursor-pointer hover:bg-white/10"
                      >
                        Spotlight speaker
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </li>
            ))}
          </ul>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
