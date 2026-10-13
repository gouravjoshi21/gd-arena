import { AudioLines, Ellipsis, Hand, MicOff, UsersRound } from "lucide-react";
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

interface ParticipantListSidebarProps {
  participants: RealParticipant[];
  selectedParticipantId: string;
  onSelectParticipant: (id: string) => void;
}

export function ParticipantListSidebar({
  participants,
  selectedParticipantId,
  onSelectParticipant,
}: ParticipantListSidebarProps) {
  return (
    <Card className="min-h-[220px] lg:min-h-0 flex flex-col shrink-0 border-[#3f3f46]/80 bg-[#131218]/90 shadow-xl backdrop-blur-md rounded-[12px] p-0">
      <CardHeader className="p-3 sm:p-4 pb-2 shrink-0 space-y-1">
        <div className="flex items-center justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <UsersRound className="h-4 w-4 shrink-0 text-white/85" />
            <CardTitle className="truncate text-xs sm:text-sm font-semibold text-white">
              People in Room ({participants.length})
            </CardTitle>
          </div>
        </div>
        <p className="text-[11px] text-[#a1a1aa] pb-1 border-b border-[#3f3f46]/40">
          Only active participants in this session are listed.
        </p>
      </CardHeader>

      <CardContent className="flex-1 p-0 px-3 sm:px-4 pb-3 min-h-0">
        <ScrollArea className="h-full max-h-[calc(100vh-280px)] pr-2">
          <ul aria-label="Participants list" className="space-y-1">
            {participants.map((participant) => (
              <li
                key={participant.id}
                className="relative flex h-[58px] items-center gap-2.5 border-b border-[#3f3f46]/30 last:border-0"
              >
                <button
                  type="button"
                  aria-label={`Select ${participant.name}`}
                  aria-pressed={selectedParticipantId === participant.id}
                  onClick={() => onSelectParticipant(participant.id)}
                  className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left p-1 transition-colors cursor-pointer ${
                    selectedParticipantId === participant.id
                      ? "bg-white/[0.08]"
                      : "hover:bg-white/[0.03]"
                  }`}
                >
                  {/* shadcn Avatar */}
                  <div className="relative">
                    <Avatar className="size-8 sm:size-9 border border-violet-500/30">
                      <AvatarFallback className="bg-violet-600/25 text-violet-300 font-semibold text-xs">
                        {getInitials(participant.name)}
                      </AvatarFallback>
                    </Avatar>
                    {participant.status === "Speaking" ? (
                      <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full border border-[#131218] bg-violet-400 animate-pulse" />
                    ) : (
                      <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full border border-[#131218] bg-emerald-400" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium text-white flex items-center gap-1.5">
                      <span className="truncate">{participant.name}</span>
                      {participant.isLocal && (
                        <Badge variant="secondary" className="px-1 py-0 text-[8px] font-mono bg-violet-500/20 text-violet-300 border-none">
                          You
                        </Badge>
                      )}
                      {!participant.isLocal && (
                        <Badge variant="secondary" className="px-1 py-0 text-[8px] font-mono bg-emerald-500/20 text-emerald-400 border-none shrink-0">
                          LIVE
                        </Badge>
                      )}
                    </div>
                    <div
                      className={`text-[10px] ${
                        participant.status === "Speaking"
                          ? "text-emerald-400 font-medium"
                          : "text-[#a1a1aa]"
                      }`}
                    >
                      {participant.status}
                    </div>
                  </div>
                </button>

                {participant.isHost && (
                  <Badge variant="outline" className="border-violet-500/30 bg-violet-500/10 text-violet-300 text-[9px] px-1.5 py-0.5">
                    Host
                  </Badge>
                )}

                {participant.handRaised && (
                  <Hand aria-label="Hand raised" className="h-3.5 w-3.5 shrink-0 text-violet-400" />
                )}

                {participant.isMuted ? (
                  <MicOff className="h-3.5 w-3.5 shrink-0 text-[#a1a1aa]" />
                ) : (
                  <AudioLines
                    className={`h-4 w-4 shrink-0 ${
                      participant.status === "Speaking"
                        ? "text-emerald-400 animate-pulse"
                        : "text-violet-400"
                    }`}
                  />
                )}

                {!participant.isLocal && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-6 text-[#a1a1aa] hover:text-white"
                        aria-label={`Options for ${participant.name}`}
                      >
                        <Ellipsis className="h-3.5 w-3.5 rotate-90" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-36">
                      <DropdownMenuItem
                        onClick={() => onSelectParticipant(participant.id)}
                        className="text-xs cursor-pointer"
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
