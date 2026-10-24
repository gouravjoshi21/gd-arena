import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
  Copy,
  Check,
  Trophy,
} from "lucide-react";
import { adminApi, type AdminRoom } from "@/lib/api";

interface RoomDetailsDialogProps {
  room: AdminRoom | null;
  token?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApprove?: (code: string) => Promise<void>;
  onReject?: (room: AdminRoom) => void;
  onMonitorLive?: (room: AdminRoom) => void;
}

export function RoomDetailsDialog({
  room: initialRoom,
  token,
  open,
  onOpenChange,
  onApprove,
  onReject,
  onMonitorLive,
}: RoomDetailsDialogProps) {
  const [room, setRoom] = useState<AdminRoom | null>(initialRoom);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [approving, setApproving] = useState(false);

  useEffect(() => {
    if (!initialRoom || !open) return;
    setRoom(initialRoom);
    setLoading(true);

    adminApi
      .getRoomDetails(initialRoom.code, token)
      .then((res) => {
        if (res.success && res.data?.room) {
          setRoom(res.data.room);
        }
      })
      .finally(() => setLoading(false));
  }, [initialRoom, open, token]);

  if (!room) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(room.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApprove = async () => {
    if (!onApprove) return;
    setApproving(true);
    try {
      await onApprove(room.code);
      setRoom((prev) => (prev ? { ...prev, approvalStatus: "APPROVED" } : null));
    } finally {
      setApproving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground font-semibold">
                {room.code}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-muted-foreground hover:text-foreground"
                onClick={handleCopyCode}
                title="Copy Room Code"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              {room.approvalStatus === "APPROVED" && (
                <Badge variant="outline" className="border-emerald-500/40 text-emerald-400 bg-emerald-500/10">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Approved
                </Badge>
              )}
              {room.approvalStatus === "PENDING" && (
                <Badge variant="outline" className="border-amber-500/40 text-amber-400 bg-amber-500/10 animate-pulse">
                  <Clock className="h-3 w-3 mr-1" /> Awaiting Approval
                </Badge>
              )}
              {room.approvalStatus === "REJECTED" && (
                <Badge variant="outline" className="border-rose-500/40 text-rose-400 bg-rose-500/10">
                  <XCircle className="h-3 w-3 mr-1" /> Rejected
                </Badge>
              )}
              <Badge variant="secondary" className="capitalize text-xs">
                {room.status.toLowerCase()}
              </Badge>
            </div>
          </div>
          <DialogTitle className="text-xl font-bold mt-2 text-foreground">
            {room.name}
          </DialogTitle>
          <DialogDescription className="text-sm font-medium text-primary/90 mt-1">
            Topic: {room.topic}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-3">
          {/* Room Description */}
          {room.description && (
            <div className="bg-muted/40 rounded-lg p-3 text-sm text-muted-foreground">
              <div className="text-xs font-semibold uppercase text-muted-foreground/70 mb-1">
                Description & Prompt
              </div>
              <p className="whitespace-pre-wrap">{room.description}</p>
            </div>
          )}

          {/* Rejection Alert if rejected */}
          {room.approvalStatus === "REJECTED" && room.rejectionReason && (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 text-sm text-rose-300">
              <div className="flex items-center gap-2 font-semibold">
                <ShieldAlert className="h-4 w-4 text-rose-400" />
                Rejection Reason
              </div>
              <p className="mt-1 text-xs text-rose-200">{room.rejectionReason}</p>
            </div>
          )}

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-card border border-border/60 rounded-lg p-2.5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" /> Duration
              </div>
              <div className="font-semibold text-base mt-1">{room.duration || 30} mins</div>
            </div>
            <div className="bg-card border border-border/60 rounded-lg p-2.5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users className="h-3.5 w-3.5" /> Participants
              </div>
              <div className="font-semibold text-base mt-1">
                {room.participants?.length ?? room._count?.participants ?? 0}
              </div>
            </div>
            <div className="bg-card border border-border/60 rounded-lg p-2.5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" /> Created
              </div>
              <div className="font-semibold text-xs mt-1 truncate" title={new Date(room.createdAt).toLocaleString()}>
                {new Date(room.createdAt).toLocaleDateString()}
              </div>
            </div>
            <div className="bg-card border border-border/60 rounded-lg p-2.5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5" /> Reviewed By
              </div>
              <div className="font-semibold text-xs mt-1 truncate">
                {room.approvedBy?.name || "Pending"}
              </div>
            </div>
          </div>

          <Separator className="bg-border/60" />

          {/* Host Card */}
          <div>
            <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-2">
              Discussion Host
            </h4>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-card border border-border/60">
              <Avatar className="h-10 w-10 rounded-full border border-primary/20 shrink-0">
                {room.host?.avatarUrl && (
                  <AvatarImage src={room.host.avatarUrl} alt={room.host?.name || "Host"} className="object-cover rounded-full" />
                )}
                <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                  {room.host?.name?.charAt(0).toUpperCase() || "H"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm truncate">{room.host?.name}</div>
                <div className="text-xs text-muted-foreground truncate">{room.host?.email}</div>
              </div>
              <Badge variant="outline" className="text-xs">
                Room Creator
              </Badge>
            </div>
          </div>

          {/* Participants List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider">
                Participants ({room.participants?.length || 0})
              </h4>
            </div>

            {loading ? (
              <div className="text-xs text-muted-foreground py-4 text-center">Loading participants...</div>
            ) : !room.participants || room.participants.length === 0 ? (
              <div className="text-xs text-muted-foreground py-4 text-center bg-muted/20 rounded-lg">
                No participants joined yet.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {room.participants.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 p-2 rounded-md bg-card/60 border border-border/40 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar className="h-6 w-6 rounded-full shrink-0">
                        {p.user?.avatarUrl && (
                          <AvatarImage src={p.user.avatarUrl} alt={p.user?.name || "Participant"} className="object-cover rounded-full" />
                        )}
                        <AvatarFallback className="text-[10px] bg-muted">
                          {p.user?.name?.charAt(0).toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="truncate">
                        <span className="font-medium">{p.user?.name}</span>
                        <span className="text-muted-foreground ml-1.5">({p.user?.email})</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-mono text-muted-foreground uppercase">{p.role}</span>
                      <Badge
                        variant="secondary"
                        className={
                          p.status === "ACTIVE"
                            ? "bg-emerald-500/10 text-emerald-400 text-[10px]"
                            : p.status === "PENDING"
                            ? "bg-amber-500/10 text-amber-400 text-[10px]"
                            : "text-[10px]"
                        }
                      >
                        {p.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 pt-3 border-t border-border/60">
          <div className="flex items-center gap-2">
            {room.status === "COMPLETED" && (
              <Button
                variant="outline"
                size="sm"
                asChild
                className="gap-1.5 text-violet-400 border-violet-500/30 hover:bg-violet-500/10 hover:text-violet-300"
              >
                <Link to={`/room/${room.code}/results`}>
                  <Trophy className="h-3.5 w-3.5 text-violet-400" />
                  View GD Results
                </Link>
              </Button>
            )}
            {room.status === "ACTIVE" && onMonitorLive && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-blue-400 border-blue-500/30 hover:bg-blue-500/10"
                onClick={() => {
                  onOpenChange(false);
                  onMonitorLive(room);
                }}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Live Monitor
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {room.approvalStatus === "PENDING" && (
              <>
                {onReject && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-rose-400 border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-300"
                    onClick={() => {
                      onOpenChange(false);
                      onReject(room);
                    }}
                  >
                    <XCircle className="h-4 w-4 mr-1.5" />
                    Reject Room
                  </Button>
                )}
                {onApprove && (
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-500 text-white"
                    disabled={approving}
                    onClick={handleApprove}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1.5" />
                    {approving ? "Approving..." : "Approve Room"}
                  </Button>
                )}
              </>
            )}
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
