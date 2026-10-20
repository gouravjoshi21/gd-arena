import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Clock, Hash } from "lucide-react";
import { AdminRoom } from "@/lib/api";

interface RoomCardProps {
  room: AdminRoom;
  onClick: () => void;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString();
}

export function RoomCard({ room, onClick }: RoomCardProps) {
  const isActive = room.status === "ACTIVE";

  return (
    <Card
      className="cursor-pointer hover:bg-accent/50 transition-colors border-border"
      onClick={onClick}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base leading-snug">{room.name}</CardTitle>
          {isActive ? (
            <Badge className="bg-green-500/20 text-green-400 border-green-500/30 shrink-0">
              LIVE
            </Badge>
          ) : (
            <Badge
              variant={room.status === "COMPLETED" ? "secondary" : "destructive"}
              className="shrink-0"
            >
              {room.status}
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground line-clamp-2">{room.topic}</p>
      </CardHeader>
      <CardContent className="pt-0 space-y-1.5">
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Hash size={14} />
          <span className="font-mono">{room.code}</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Users size={14} />
          <span>
            {room._count?.participants ?? 0} active participant
            {(room._count?.participants ?? 0) !== 1 ? "s" : ""}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock size={14} />
          <span>Started: {formatDate(room.startedAt)}</span>
        </div>
        {!isActive && room.endedAt && (
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock size={14} />
            <span>Ended: {formatDate(room.endedAt)}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
