import { useState } from "react";
import { AudioLines, Ellipsis, Hand, MicOff, UsersRound } from "lucide-react";
import type { RealParticipant } from "./types";
import { getInitials } from "./utils";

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
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  return (
    <aside
      aria-label="Participants panel"
      className="min-h-[220px] rounded-[12px] border border-white/10 bg-[#0a1019] lg:min-h-0 flex flex-col shrink-0"
    >
      <div className="h-full p-3 sm:p-4 flex flex-col">
        <div className="flex h-7 items-center justify-between shrink-0">
          <div className="flex min-w-0 items-center gap-2">
            <UsersRound className="h-4 w-4 shrink-0 text-white/85" />
            <h2 className="truncate text-xs sm:text-sm font-semibold text-white">
              People in Room ({participants.length})
            </h2>
          </div>
        </div>

        <p className="text-[11px] text-white/50 pt-1 border-b border-white/10 pb-2">
          Only active participants in this session are listed.
        </p>

        <ul
          aria-label="Participants list"
          className="px-0.5 flex-1 overflow-y-auto mt-2 space-y-1"
        >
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
                className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left p-1 transition-colors cursor-pointer ${
                  selectedParticipantId === participant.id ? "bg-white/[0.06]" : "hover:bg-white/[0.02]"
                }`}
              >
                {/* Initials circle with online/speaking dot */}
                <div className="relative flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-violet-600/25 text-violet-300 font-semibold text-xs border border-violet-500/30">
                  {getInitials(participant.name)}
                  {participant.status === "Speaking" ? (
                    <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full border border-[#0a1019] bg-violet-400 animate-pulse" />
                  ) : (
                    <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full border border-[#0a1019] bg-emerald-400" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-white flex items-center gap-1.5">
                    <span className="truncate">{participant.name}</span>
                    {participant.isLocal && (
                      <span className="rounded bg-violet-500/25 px-1 py-0.2 text-[8px] font-mono text-violet-300">
                        You
                      </span>
                    )}
                    {!participant.isLocal && (
                      <span className="rounded bg-emerald-500/20 px-1 py-0.2 text-[8px] font-mono text-emerald-400 shrink-0">
                        LIVE
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[10px] ${
                      participant.status === "Speaking" ? "text-emerald-400 font-medium" : "text-slate-400"
                    }`}
                  >
                    {participant.status}
                  </div>
                </div>
              </button>

              {participant.isHost && (
                <span className="rounded-md bg-violet-500/15 px-1.5 py-0.5 text-[9px] font-medium text-violet-400">
                  Host
                </span>
              )}

              {participant.handRaised && (
                <Hand aria-label="Hand raised" className="h-3.5 w-3.5 shrink-0 text-violet-400" />
              )}

              {participant.isMuted ? (
                <MicOff className="h-3.5 w-3.5 shrink-0 text-violet-400" />
              ) : (
                <AudioLines
                  className={`h-4 w-4 shrink-0 ${
                    participant.status === "Speaking" ? "text-emerald-400 animate-pulse" : "text-violet-400"
                  }`}
                />
              )}

              {!participant.isLocal && (
                <button
                  type="button"
                  aria-label={`Options for ${participant.name}`}
                  aria-expanded={openMenuId === participant.id}
                  onClick={() =>
                    setOpenMenuId((openId) => (openId === participant.id ? null : participant.id))
                  }
                  className="flex h-7 w-5 shrink-0 items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                >
                  <Ellipsis className="h-3.5 w-3.5 rotate-90" />
                </button>
              )}

              {openMenuId === participant.id && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%-0.25rem)] z-30 min-w-36 rounded-lg border border-white/10 bg-[#111827] p-1.5 shadow-xl"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectParticipant(participant.id);
                      setOpenMenuId(null);
                    }}
                    className="w-full rounded-md px-2.5 py-1.5 text-left text-xs text-white hover:bg-white/[0.08] cursor-pointer"
                  >
                    Spotlight speaker
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
