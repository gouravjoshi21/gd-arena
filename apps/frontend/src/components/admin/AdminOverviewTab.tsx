import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  Eye,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SectionCards } from "@/components/section-cards";
import { ChartAreaInteractive } from "@/components/chart-area-interactive";
import { adminApi, type AdminOverviewData, type AdminRoom } from "@/lib/api";

interface AdminOverviewTabProps {
  token?: string;
  onNavigateToRooms: (filter?: "PENDING" | "ACTIVE" | "COMPLETED") => void;
  onNavigateToUsers: () => void;
  onSelectRoom: (room: AdminRoom) => void;
  onApproveRoom: (code: string) => Promise<void>;
  onRejectRoom: (room: AdminRoom) => void;
}

export function AdminOverviewTab({
  token,
  onNavigateToRooms,
  onNavigateToUsers,
  onSelectRoom,
  onApproveRoom,
  onRejectRoom,
}: AdminOverviewTabProps) {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [approvingCode, setApprovingCode] = useState<string | null>(null);

  const fetchOverview = () => {
    setLoading(true);
    adminApi
      .getOverview(token)
      .then((res) => {
        if (res.success && res.data) {
          setData(res.data);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOverview();
  }, [token]);

  const handleApprove = async (code: string) => {
    setApprovingCode(code);
    try {
      await onApproveRoom(code);
      fetchOverview();
    } finally {
      setApprovingCode(null);
    }
  };

  const metrics = data?.metrics || {
    totalUsers: 0,
    totalRooms: 0,
    pendingRooms: 0,
    activeRooms: 0,
    completedRooms: 0,
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Platform Overview
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Monitor real-time discussions, evaluate pending room submissions, and manage members.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchOverview}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Official Shadcn Section Cards */}
      <SectionCards
        metrics={metrics}
        loading={loading}
        onPendingClick={() => onNavigateToRooms("PENDING")}
        onRoomsClick={() => onNavigateToRooms()}
        onUsersClick={onNavigateToUsers}
      />

      {/* Official Shadcn Interactive Area Chart */}
      <div className="pt-2">
        <ChartAreaInteractive data={data?.activityTrends} />
      </div>

      {/* Main Content Split: Pending Room Approvals + Recent Users */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Action Required: Pending Room Approvals */}
        <Card className="lg:col-span-2 bg-card/70 border-border/60">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-semibold">
                  Action Required: Discussion Approval Queue
                </CardTitle>
                {metrics.pendingRooms > 0 && (
                  <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/30 text-xs">
                    {metrics.pendingRooms} pending
                  </Badge>
                )}
              </div>
              <CardDescription className="text-xs mt-0.5">
                Hosts can only enter their room after you approve it.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigateToRooms("PENDING")}
              className="text-xs text-primary gap-1"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-8 text-center text-xs text-muted-foreground">Loading queue...</div>
            ) : !data?.recentPending || data.recentPending.length === 0 ? (
              <div className="py-12 text-center rounded-lg border border-dashed border-border/60 bg-muted/10">
                <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto mb-2" />
                <h4 className="font-medium text-sm text-foreground">All Clear!</h4>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto mt-1">
                  There are no discussion rooms waiting for admin approval right now.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {data.recentPending.map((room) => (
                  <div
                    key={room.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-card border border-border/50 hover:border-border transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted text-foreground font-semibold">
                          {room.code}
                        </span>
                        <h4 className="font-semibold text-sm text-foreground truncate">
                          {room.name}
                        </h4>
                        <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-400 border-amber-500/30">
                          {room.duration || 30} mins
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 truncate">
                        Topic: <span className="text-foreground/90">{room.topic}</span>
                      </p>
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-1.5">
                        <span>Host: {room.host.name} ({room.host.email})</span>
                        <span>•</span>
                        <span>{new Date(room.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-xs text-muted-foreground hover:text-foreground"
                        onClick={() => onSelectRoom(room)}
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" /> Details
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs text-rose-400 border-rose-500/30 hover:bg-rose-500/10"
                        onClick={() => onRejectRoom(room)}
                      >
                        <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                      </Button>
                      <Button
                        size="sm"
                        className="h-8 text-xs bg-emerald-600 hover:bg-emerald-500 text-white"
                        disabled={approvingCode === room.code}
                        onClick={() => handleApprove(room.code)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                        {approvingCode === room.code ? "Approving..." : "Approve"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right 1 Col: Recent Members */}
        <Card className="bg-card/70 border-border/60">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-semibold">Recent Members</CardTitle>
              <CardDescription className="text-xs mt-0.5">
                New accounts created on GD Arena.
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onNavigateToUsers}
              className="text-xs text-primary gap-1"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="py-8 text-center text-xs text-muted-foreground">Loading members...</div>
            ) : !data?.recentUsers || data.recentUsers.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">No users found.</div>
            ) : (
              <div className="space-y-3">
                {data.recentUsers.map((u) => (
                  <Link
                    key={u.id}
                    to={`/profile/${u.id}`}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-card/60 border border-border/40 hover:border-primary/40 hover:bg-muted/30 transition-all text-xs group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar className="h-8 w-8 rounded-full border border-border shrink-0">
                        {u.avatarUrl && (
                          <AvatarImage src={u.avatarUrl} alt={u.name} className="object-cover rounded-full" />
                        )}
                        <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
                          {u.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="font-semibold text-foreground truncate group-hover:text-primary transition-colors flex items-center gap-1.5">
                          <span>{u.name}</span>
                          <UserCheck className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity text-primary" />
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">{u.email}</div>
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-1.5">
                      {u.role === "ADMIN" ? (
                        <Badge variant="outline" className="text-[10px] border-primary/40 text-primary">
                          Admin
                        </Badge>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
