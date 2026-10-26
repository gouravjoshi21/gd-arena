import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Check,
  Ellipsis,
  FileText,
  Hand,
  Loader2,
  MicOff,
  Sparkles,
  UserCheck,
  UsersRound,
  X,
} from "lucide-react";
import type { RealParticipant } from "./types";
import type { LiveTranscriptItem, ActiveCaption } from "./hooks";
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
  liveTranscripts?: LiveTranscriptItem[];
  activeCaption?: ActiveCaption | null;
  isTranscriptionConnected?: boolean;
  waitingParticipants?: RoomParticipant[];
  reviewingId?: number | null;
  onReview?: (participantId: number, action: "approve" | "reject") => Promise<void>;
  waitingActionError?: string | null;
}

export function ParticipantListSidebar({
  participants,
  selectedParticipantId,
  onSelectParticipant,
  roomId,
  isHost,
  liveTranscripts = [],
  activeCaption = null,
  isTranscriptionConnected = false,
  waitingParticipants: propWaitingParticipants,
  reviewingId: propReviewingId,
  onReview: propOnReview,
  waitingActionError,
}: ParticipantListSidebarProps) {
  const [activeTab, setActiveTab] = useState<"participants" | "transcripts">("participants");
  const [internalWaitingParticipants, setInternalWaitingParticipants] = useState<RoomParticipant[]>([]);
  const [internalReviewingId, setInternalReviewingId] = useState<number | null>(null);
  const [disqualifyingUserId, setDisqualifyingUserId] = useState<number | null>(null);
  const [participantActionError, setParticipantActionError] = useState<string | null>(null);
  const prevWaitingCountRef = useRef<number>(0);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  const waitingParticipants = propWaitingParticipants ?? internalWaitingParticipants;
  const reviewingId = propReviewingId ?? internalReviewingId;
  const displayActionError = waitingActionError ?? participantActionError;

  useEffect(() => {
    if (activeTab === "transcripts") {
      transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [liveTranscripts.length, activeCaption?.text, activeTab]);

  // Sound alert & auto-switch to Participants tab when new participants enter waiting queue
  useEffect(() => {
    if (waitingParticipants.length > prevWaitingCountRef.current) {
      if (isHost) {
        setActiveTab("participants");
      }
    }
    prevWaitingCountRef.current = waitingParticipants.length;
  }, [waitingParticipants.length, isHost]);

  // Fallback fetcher only if propWaitingParticipants is not provided externally
  useEffect(() => {
    if (propWaitingParticipants !== undefined) return;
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
          setInternalWaitingParticipants(newParticipants);
        }
      } catch {
        // Ignored if user is not host or network error
      }
    };

    fetchWaiting();
    return () => {
      isSubscribed = false;
    };
  }, [roomId, isHost, propWaitingParticipants]);

  const handleReview = async (participantId: number, action: "approve" | "reject") => {
    if (propOnReview) {
      return propOnReview(participantId, action);
    }
    if (!roomId) return;
    const token = localStorage.getItem("accessToken");
    if (!token) return;

    setInternalReviewingId(participantId);
    try {
      const res = await roomApi.reviewParticipant(roomId, participantId, action, token);
      if (res.success) {
        setInternalWaitingParticipants((prev) => prev.filter((p) => p.id !== participantId));
      }
    } finally {
      setInternalReviewingId(null);
    }
  };

  const handleDisqualify = async (participant: RealParticipant) => {
    if (!roomId || !participant.userId) return;
    const confirmed = window.confirm(
      `Disqualify ${participant.name}? They will be removed from the room and cannot rejoin.`
    );
    if (!confirmed) return;

    const token = localStorage.getItem("accessToken");
    if (!token) {
      setParticipantActionError("You must be signed in to disqualify a participant.");
      return;
    }

    setDisqualifyingUserId(participant.userId);
    setParticipantActionError(null);
    try {
      const result = await roomApi.disqualifyParticipant(
        roomId,
        participant.userId,
        token
      );
      if (!result.success) {
        throw new Error(result.message || "Failed to disqualify participant.");
      }
    } catch (err) {
      setParticipantActionError(
        err instanceof Error ? err.message : "Failed to disqualify participant."
      );
    } finally {
      setDisqualifyingUserId(null);
    }
  };

  return (
    <Card className="min-h-[100dvh] lg:min-h-0 h-full w-full min-w-0 flex flex-col flex-1 border-x-0 border-t border-b-0 lg:border lg:border-white/10 bg-[#141318] shadow-2xl backdrop-blur-md rounded-t-2xl rounded-b-none lg:rounded-2xl p-0">
      <CardHeader className="p-3.5 sm:p-4 pb-2.5 shrink-0 space-y-1">
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-1.5 lg:hidden" />
        <div className="flex items-center justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <UsersRound className="size-4 shrink-0 text-zinc-300" />
            <CardTitle className="truncate text-xs sm:text-sm font-bold text-white tracking-tight">
              {activeTab === "participants" ? `People in Room (${participants.length})` : "Live Discussion Transcripts"}
            </CardTitle>
          </div>
          {isHost && (
            <Badge variant="outline" className="border-violet-500/30 bg-violet-500/10 text-violet-300 text-[10px] px-2 py-0.5">
              Host View
            </Badge>
          )}
        </div>

        {/* Tab Switcher: Participants vs Live Transcripts */}
        <div className="flex items-center rounded-xl bg-white/[0.05] p-1 border border-white/10 mt-1">
          <button
            type="button"
            onClick={() => setActiveTab("participants")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "participants"
                ? "bg-violet-600 text-white shadow"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <UsersRound className="size-3.5" />
            <span>Participants ({participants.length})</span>
            {isHost && waitingParticipants.length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-500 text-[10px] text-zinc-950 font-bold animate-pulse">
                {waitingParticipants.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("transcripts")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "transcripts"
                ? "bg-violet-600 text-white shadow"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <FileText className="size-3.5" />
            <span>Transcripts</span>
            {liveTranscripts.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-violet-900/80 text-[10px] text-violet-200">
                {liveTranscripts.length}
              </span>
            )}
            {activeCaption && activeCaption.text && (
              <span className="size-2 rounded-full bg-emerald-400 animate-pulse ml-0.5" title="Speaking now" />
            )}
          </button>
        </div>
      </CardHeader>

      <CardContent className="flex-1 p-0 px-3 sm:px-4 pb-32 lg:pb-3 min-h-0 flex flex-col">
        {displayActionError && (
          <p role="alert" className="mb-2 rounded-md bg-rose-500/10 px-2 py-1.5 text-xs text-rose-300">
            {displayActionError}
          </p>
        )}
        {activeTab === "participants" ? (
          <>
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

            <ScrollArea className="flex-1 h-full min-h-0 lg:max-h-[calc(100vh-280px)] pr-2">
              <ul aria-label="Participants list" className="space-y-1 pb-6 lg:pb-0">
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
                          {isHost && participant.userId && (
                            <DropdownMenuItem
                              variant="destructive"
                              disabled={disqualifyingUserId === participant.userId}
                              onClick={() => void handleDisqualify(participant)}
                              className="text-xs cursor-pointer"
                            >
                              Disqualify
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </li>
                ))}
              </ul>
            </ScrollArea>
          </>
        ) : (
          /* Live Transcripts View */
          <div className="flex-1 flex flex-col min-h-0 pt-1">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10 text-[11px] text-zinc-400">
              <div className="flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-violet-400" />
                <span>AI Live Transcription</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`size-2 rounded-full ${isTranscriptionConnected ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
                <span className="text-[10px] text-zinc-300 font-mono">
                  {isTranscriptionConnected ? "Active" : "Connecting..."}
                </span>
              </div>
            </div>

            <ScrollArea className="flex-1 h-full min-h-0 lg:max-h-[calc(100vh-320px)] pr-2">
              {liveTranscripts.length === 0 && (!activeCaption || !activeCaption.text) ? (
                <div className="flex flex-col items-center justify-center py-10 px-4 text-center text-zinc-400">
                  <AudioLines className="size-8 text-violet-400/50 mb-2 animate-pulse" />
                  <p className="text-xs font-medium text-zinc-300">No speech transcribed yet</p>
                  <p className="text-[11px] text-zinc-500 mt-1 max-w-[210px]">
                    Turn on your microphone and start speaking. AI will transcribe each turn in real time.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 pb-6 lg:pb-0">
                  {liveTranscripts.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 transition-all hover:border-white/20"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5">
                          <Avatar className="size-5 text-[9px] border border-violet-500/30">
                            <AvatarFallback className="bg-violet-600/30 text-violet-200 text-[9px] font-bold">
                              {getInitials(item.speakerName)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-xs font-semibold text-zinc-200 truncate max-w-[120px]">
                            {item.speakerName}
                          </span>
                        </div>
                        <span className="text-[10px] text-zinc-500 font-mono">
                          {new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 font-normal leading-relaxed pl-1">
                        "{item.text}"
                      </p>
                    </div>
                  ))}

                  {/* Real-time Live Caption for active speaker in progress */}
                  {activeCaption && activeCaption.text && (
                    <div className="rounded-xl border border-violet-500/40 bg-violet-950/25 p-2.5 transition-all shadow-md animate-in fade-in duration-200">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5">
                          <Avatar className="size-5 text-[9px] border border-violet-400/50">
                            <AvatarFallback className="bg-violet-600 text-white text-[9px] font-bold">
                              {getInitials(activeCaption.speakerName)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-xs font-semibold text-violet-200 truncate max-w-[120px]">
                            {activeCaption.speakerName}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[9px] font-medium text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full border border-emerald-500/20">
                            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Live
                          </span>
                        </div>
                        <span className="text-[10px] text-violet-300/70 font-mono">
                          Speaking...
                        </span>
                      </div>
                      <p className="text-xs text-violet-100 font-normal leading-relaxed pl-1 italic">
                        "{activeCaption.text}"
                      </p>
                    </div>
                  )}

                  <div ref={transcriptEndRef} />
                </div>
              )}
            </ScrollArea>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
