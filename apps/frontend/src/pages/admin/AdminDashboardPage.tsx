import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SectionCards } from "@/components/section-cards";
import { ChartAreaInteractive } from "@/components/chart-area-interactive";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AdminRoomsTab } from "@/components/admin/AdminRoomsTab";
import { AdminUsersTab } from "@/components/admin/AdminUsersTab";
import { RoomDetailsDialog } from "@/components/admin/RoomDetailsDialog";
import { RejectReasonDialog } from "@/components/admin/RejectReasonDialog";
import { UserDetailsDialog } from "@/components/admin/UserDetailsDialog";
import { RoomCard } from "@/components/admin/RoomCard";
import { TranscriptPanel } from "@/components/admin/TranscriptPanel";
import { Button } from "@/components/ui/button";
import { adminApi, type AdminRoom, type ActivityTrendItem } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  Radio,
  CheckSquare,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Eye,
  XCircle,
  Users,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";

export type AdminTab = "overview" | "rooms" | "users" | "transcripts";

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  const currentTabParam = searchParams.get("tab") as AdminTab | null;
  const activeTab: AdminTab =
    currentTabParam && ["overview", "rooms", "users", "transcripts"].includes(currentTabParam)
      ? currentTabParam
      : "overview";

  const handleSelectTab = (tab: string) => {
    if (tab === "overview") {
      setSearchParams({});
    } else {
      setSearchParams({ tab });
    }
  };

  const [pendingCount, setPendingCount] = useState(0);

  // Metrics and rooms data
  const [metrics, setMetrics] = useState({
    totalUsers: 0,
    totalRooms: 0,
    pendingRooms: 0,
    activeRooms: 0,
    completedRooms: 0,
  });
  const [activityTrends, setActivityTrends] = useState<ActivityTrendItem[]>([]);
  const [rooms, setRooms] = useState<AdminRoom[]>([]);
  const [loadingDashboard, setLoadingDashboard] = useState(true);

  // Dialog states
  const [selectedRoomForDetails, setSelectedRoomForDetails] = useState<AdminRoom | null>(null);
  const [selectedRoomForReject, setSelectedRoomForReject] = useState<AdminRoom | null>(null);
  const [selectedUserForDetails, setSelectedUserForDetails] = useState<number | null>(null);
  const [selectedRoomForTranscripts, setSelectedRoomForTranscripts] = useState<AdminRoom | null>(null);

  // Live monitor tab sub-states
  const [monitorSubTab, setMonitorSubTab] = useState<"active" | "completed">("active");
  const [activeRooms, setActiveRooms] = useState<AdminRoom[]>([]);
  const [completedRooms, setCompletedRooms] = useState<AdminRoom[]>([]);
  const [loadingMonitor, setLoadingMonitor] = useState(false);

  const token = localStorage.getItem("accessToken") || undefined;

  // Verify token & user role
  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }
    if (user && user.role !== "ADMIN") {
      navigate("/profile", { replace: true });
    }
  }, [token, user, navigate]);

  // Fetch dashboard overview metrics and rooms
  const fetchDashboardData = useCallback((isBackground = false) => {
    if (!token || (user && user.role !== "ADMIN")) return;
    if (!isBackground) {
      setLoadingDashboard(true);
    }
    Promise.all([
      adminApi.getOverview(token),
      adminApi.getAllRooms({}, token),
    ]).then(([overviewRes, roomsRes]) => {
      if (overviewRes.success && overviewRes.data?.metrics) {
        setMetrics(overviewRes.data.metrics);
        setPendingCount(overviewRes.data.metrics.pendingRooms);
        if (overviewRes.data.activityTrends) {
          setActivityTrends(overviewRes.data.activityTrends);
        }
      } else if (!overviewRes.success) {
        if (overviewRes.message?.includes("Admin") || overviewRes.message?.includes("forbidden")) {
          navigate("/profile", { replace: true });
        } else if (overviewRes.message?.includes("401") || overviewRes.message?.includes("unauthorized")) {
          navigate("/login", { replace: true });
        }
      }
      if (roomsRes.success && roomsRes.data?.rooms) {
        setRooms(roomsRes.data.rooms);
      }
      if (!isBackground) {
        setLoadingDashboard(false);
      }
    });
  }, [token, user, navigate]);

  useEffect(() => {
    fetchDashboardData(false);
    // Auto-update dashboard metrics and room status in real-time every 4 seconds
    const interval = setInterval(() => {
      fetchDashboardData(true);
    }, 4000);
    return () => clearInterval(interval);
  }, [fetchDashboardData, activeTab]);

  const pendingRoomsList = useMemo(() => {
    return rooms.filter((r) => r.approvalStatus === "PENDING");
  }, [rooms]);

  const activeRoomsList = useMemo(() => {
    return rooms.filter((r) => r.status === "ACTIVE");
  }, [rooms]);

  const recentCompletedList = useMemo(() => {
    return rooms.filter((r) => r.status === "COMPLETED").slice(0, 4);
  }, [rooms]);

  // Fetch live monitor rooms when on transcripts tab
  const fetchMonitorRooms = useCallback((isBackground = false) => {
    if (!token) return;
    if (!isBackground) setLoadingMonitor(true);
    if (monitorSubTab === "active") {
      adminApi.getActiveRooms(token).then((res) => {
        if (res.success && res.data) setActiveRooms(res.data.rooms);
        if (!isBackground) setLoadingMonitor(false);
      });
    } else {
      adminApi.getCompletedRooms(token).then((res) => {
        if (res.success && res.data) setCompletedRooms(res.data.rooms);
        if (!isBackground) setLoadingMonitor(false);
      });
    }
  }, [token, monitorSubTab]);

  useEffect(() => {
    if (activeTab === "transcripts") {
      fetchMonitorRooms(false);
      // Auto-update monitor rooms in real-time every 4 seconds
      const interval = setInterval(() => {
        fetchMonitorRooms(true);
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [activeTab, monitorSubTab, fetchMonitorRooms]);

  // Action: Approve Room
  const handleApproveRoom = async (code: string) => {
    if (!token) return;
    const res = await adminApi.reviewApproval(code, { action: "APPROVE" }, token);
    if (res.success) {
      fetchDashboardData();
      if (selectedRoomForDetails && selectedRoomForDetails.code === code) {
        setSelectedRoomForDetails((prev) => (prev ? { ...prev, approvalStatus: "APPROVED" } : null));
      }
    }
  };

  // Action: Confirm Reject Room
  const handleConfirmReject = async (code: string, reason: string) => {
    if (!token) return;
    const res = await adminApi.reviewApproval(code, { action: "REJECT", reason }, token);
    if (res.success) {
      fetchDashboardData();
      if (selectedRoomForDetails && selectedRoomForDetails.code === code) {
        setSelectedRoomForDetails((prev) =>
          prev ? { ...prev, approvalStatus: "REJECTED", rejectionReason: reason } : null
        );
      }
    }
  };

  const tabTitles: Record<AdminTab, string> = {
    overview: "Overview",
    rooms: "Rooms & Approvals",
    users: "Members & Roles",
    transcripts: "Live Monitoring & Transcripts",
  };

  return (
    <SidebarProvider>
      <AppSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        pendingCount={pendingCount}
      />
      <SidebarInset>
        <SiteHeader
          activeTabTitle={tabTitles[activeTab]}
          pendingCount={pendingCount}
          onPendingClick={() => handleSelectTab("rooms")}
        />

        <div className="flex flex-1 flex-col">
          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                <SectionCards
                  metrics={metrics}
                  loading={loadingDashboard}
                  onPendingClick={() => handleSelectTab("rooms")}
                  onRoomsClick={() => handleSelectTab("rooms")}
                  onUsersClick={() => handleSelectTab("users")}
                />

                <div className="px-4 lg:px-6">
                  <ChartAreaInteractive data={activityTrends} />
                </div>

                {/* Important Actionable Tasks Section */}
                <div className="px-4 lg:px-6">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left 2 Columns: Room Approvals & Live Monitoring */}
                    <div className="lg:col-span-2 space-y-6">
                      {/* Priority Action Required: Discussion Room Approval Queue */}
                      <Card className="border-border/60 bg-card/60 backdrop-blur-xs">
                        <CardHeader className="flex flex-row items-center justify-between pb-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <CardTitle className="text-base font-semibold flex items-center gap-2">
                                <AlertCircle className="size-4 text-amber-500" />
                                Action Required: Room Approvals
                              </CardTitle>
                              {pendingRoomsList.length > 0 ? (
                                <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/30 text-xs font-medium">
                                  {pendingRoomsList.length} pending review
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-xs font-medium">
                                  Queue Clear
                                </Badge>
                              )}
                            </div>
                            <CardDescription className="text-xs">
                              Review host requests. Unapproved rooms cannot be accessed by participants.
                            </CardDescription>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSelectTab("rooms")}
                            className="text-xs text-primary gap-1"
                          >
                            All rooms <ArrowRight className="size-3.5" />
                          </Button>
                        </CardHeader>
                        <CardContent>
                          {pendingRoomsList.length === 0 ? (
                            <div className="py-8 text-center rounded-lg border border-dashed border-border/60 bg-muted/5">
                              <ShieldCheck className="size-8 text-emerald-400 mx-auto mb-2" />
                              <h4 className="font-medium text-sm text-foreground">No Pending Room Approvals</h4>
                              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
                                All created discussion rooms have been reviewed. Hosts are cleared to conduct their sessions.
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {pendingRoomsList.slice(0, 4).map((room) => (
                                <div
                                  key={room.id}
                                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-card border border-border/60 hover:border-border transition-all"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted text-foreground font-semibold">
                                        {room.code}
                                      </span>
                                      <h4 className="font-semibold text-sm text-foreground truncate">
                                        {room.name}
                                      </h4>
                                      <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20">
                                        {room.duration || 30} mins
                                      </Badge>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1 truncate">
                                      Topic: <span className="text-foreground/90 font-medium">{room.topic}</span>
                                    </p>
                                    <div className="flex items-center gap-2.5 text-[11px] text-muted-foreground mt-1.5 flex-wrap">
                                      <span>Host: <strong className="text-foreground/80">{room.host?.name || "Unknown"}</strong> ({room.host?.email})</span>
                                      <span>•</span>
                                      <span>{new Date(room.createdAt).toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 text-xs text-muted-foreground hover:text-foreground"
                                      onClick={() => setSelectedRoomForDetails(room)}
                                    >
                                      <Eye className="size-3.5 mr-1" /> Details
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8 text-xs text-rose-400 border-rose-500/30 hover:bg-rose-500/10"
                                      onClick={() => setSelectedRoomForReject(room)}
                                    >
                                      <XCircle className="size-3.5 mr-1" /> Reject
                                    </Button>
                                    <Button
                                      size="sm"
                                      className="h-8 text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
                                      onClick={() => handleApproveRoom(room.code)}
                                    >
                                      <CheckCircle2 className="size-3.5 mr-1" /> Approve
                                    </Button>
                                  </div>
                                </div>
                              ))}
                              {pendingRoomsList.length > 4 && (
                                <div className="pt-1 text-center">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-xs w-full"
                                    onClick={() => handleSelectTab("rooms")}
                                  >
                                    +{pendingRoomsList.length - 4} more rooms awaiting approval
                                  </Button>
                                </div>
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* Live Active Discussions (if any ongoing) */}
                      {activeRoomsList.length > 0 && (
                        <Card className="border-emerald-500/30 bg-emerald-950/10 backdrop-blur-xs">
                          <CardHeader className="flex flex-row items-center justify-between pb-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                                <CardTitle className="text-base font-semibold text-foreground">
                                  Active Discussions in Progress
                                </CardTitle>
                                <Badge variant="outline" className="border-emerald-500/30 text-emerald-400 text-xs">
                                  {activeRoomsList.length} Live
                                </Badge>
                              </div>
                              <CardDescription className="text-xs">
                                Ongoing group discussion sessions currently active.
                              </CardDescription>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSelectTab("transcripts")}
                              className="text-xs text-emerald-400 gap-1"
                            >
                              Live Monitor <ArrowRight className="size-3.5" />
                            </Button>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-3">
                              {activeRoomsList.map((room) => (
                                <div
                                  key={room.id}
                                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-card/80 border border-emerald-500/20 hover:border-emerald-500/40 transition-all"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
                                        {room.code}
                                      </span>
                                      <h4 className="font-semibold text-sm text-foreground truncate">
                                        {room.name}
                                      </h4>
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1 truncate">
                                      Topic: <span className="text-foreground/90 font-medium">{room.topic}</span>
                                    </p>
                                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-1.5">
                                      <span>Host: {room.host?.name || "Host"}</span>
                                      <span>•</span>
                                      <span>{room._count?.participants || room.participants?.length || 0} participants connected</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                    <Button
                                      size="sm"
                                      className="h-8 text-xs bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5"
                                      onClick={() => setSelectedRoomForTranscripts(room)}
                                    >
                                      <Radio className="size-3.5 animate-pulse" /> Live Monitor
                                    </Button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </div>

                    {/* Right 1 Column: Actionable Moderation Shortcuts & Recent Completed */}
                    <div className="space-y-6">
                      <Card className="border-border/60 bg-card/60 backdrop-blur-xs">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <Sparkles className="size-4 text-primary" />
                            Administrative Tasks
                          </CardTitle>
                          <CardDescription className="text-xs">
                            Essential moderation, membership, and platform workflows.
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {/* Task 1 */}
                          <div
                            onClick={() => handleSelectTab("rooms")}
                            className="p-3 rounded-lg border border-border/50 bg-card hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer group"
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                                <CheckSquare className="size-3.5 text-primary" />
                                Moderate Discussion Rooms
                              </span>
                              {pendingRoomsList.length > 0 ? (
                                <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-400 border-amber-500/30">
                                  {pendingRoomsList.length} action needed
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-500/20">
                                  Clear
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                              Approve new host requests, inspect room duration, participants, and settings.
                            </p>
                          </div>

                          {/* Task 2 */}
                          <div
                            onClick={() => handleSelectTab("users")}
                            className="p-3 rounded-lg border border-border/50 bg-card hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer group"
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                                <Users className="size-3.5 text-primary" />
                                Manage Member Roles & Access
                              </span>
                              <Badge variant="outline" className="text-[10px] text-primary border-primary/20">
                                {metrics.totalUsers} users
                              </Badge>
                            </div>
                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                              Inspect member participation, view joined rooms, and assign administrator privileges.
                            </p>
                          </div>

                          {/* Task 3 */}
                          <div
                            onClick={() => handleSelectTab("transcripts")}
                            className="p-3 rounded-lg border border-border/50 bg-card hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer group"
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                                <Radio className="size-3.5 text-emerald-400" />
                                Live Stream & Transcripts
                              </span>
                              {metrics.activeRooms > 0 ? (
                                <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-400 border-emerald-500/30">
                                  {metrics.activeRooms} live now
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-[10px] text-muted-foreground">
                                  Standby
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                              Monitor real-time speaker audio, speech diarization, and turn-taking events.
                            </p>
                          </div>

                          {/* Task 4 */}
                          <div
                            onClick={() => handleSelectTab("rooms")}
                            className="p-3 rounded-lg border border-border/50 bg-card hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer group"
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                                <Trophy className="size-3.5 text-cyan-400" />
                                Review Evaluated Sessions
                              </span>
                              <Badge variant="outline" className="text-[10px] text-cyan-400 border-cyan-500/20">
                                {metrics.completedRooms} evaluated
                              </Badge>
                            </div>
                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                              Inspect AI evaluation scores, argumentation quality, and participant ranking standings.
                            </p>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Completed Discussions Quick Preview */}
                      {recentCompletedList.length > 0 && (
                        <Card className="border-border/60 bg-card/60 backdrop-blur-xs">
                          <CardHeader className="pb-3 flex flex-row items-center justify-between">
                            <div>
                              <CardTitle className="text-xs font-semibold">Recent Completed Sessions</CardTitle>
                              <CardDescription className="text-[11px]">Latest evaluated discussions</CardDescription>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSelectTab("rooms")}
                              className="text-[11px] text-primary h-7 px-2"
                            >
                              All <ArrowRight className="size-3 ml-1" />
                            </Button>
                          </CardHeader>
                          <CardContent className="space-y-2 pt-0">
                            {recentCompletedList.map((room) => (
                              <div
                                key={room.id}
                                className="flex items-center justify-between gap-2 p-2 rounded-md bg-muted/20 hover:bg-muted/40 transition-colors text-xs"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="font-medium text-foreground truncate">{room.name}</div>
                                  <div className="text-[10px] text-muted-foreground truncate font-mono">{room.code} • {room.topic}</div>
                                </div>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-[11px] shrink-0 text-primary border-primary/20"
                                  onClick={() => navigate(`/room/${room.code}/results`)}
                                >
                                  Results
                                </Button>
                              </div>
                            ))}
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Rooms & Approvals Tab */}
          {activeTab === "rooms" && (
            <AdminRoomsTab
              token={token}
              onSelectRoom={(room) => setSelectedRoomForDetails(room)}
              onApproveRoom={handleApproveRoom}
              onRejectRoom={(room) => setSelectedRoomForReject(room)}
              onMonitorLive={(room) => setSelectedRoomForTranscripts(room)}
            />
          )}

          {/* Members & Roles Tab */}
          {activeTab === "users" && (
            <AdminUsersTab
              token={token}
              onSelectUser={(user) => setSelectedUserForDetails(user.id)}
            />
          )}

          {/* Live Monitor / Transcripts Tab */}
          {activeTab === "transcripts" && (
            <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">
                    Discussion Monitoring & Transcripts
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Observe live discussion rooms or review past transcripts.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant={monitorSubTab === "active" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setMonitorSubTab("active")}
                  >
                    <Radio className="mr-1.5 h-3.5 w-3.5" />
                    Active GDs
                  </Button>
                  <Button
                    variant={monitorSubTab === "completed" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setMonitorSubTab("completed")}
                  >
                    <CheckSquare className="mr-1.5 h-3.5 w-3.5" />
                    Completed
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => fetchMonitorRooms(false)}
                    disabled={loadingMonitor}
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingMonitor ? "animate-spin" : ""}`} />
                  </Button>
                </div>
              </div>

              {loadingMonitor ? (
                <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
                  Loading discussion rooms...
                </div>
              ) : (monitorSubTab === "active" ? activeRooms : completedRooms).length === 0 ? (
                <div className="flex-1 flex items-center justify-center rounded-lg border border-dashed">
                  <p className="text-sm text-muted-foreground">
                    No {monitorSubTab === "active" ? "active" : "completed"} GDs found.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {(monitorSubTab === "active" ? activeRooms : completedRooms).map((room) => (
                    <RoomCard
                      key={room.id}
                      room={room}
                      onClick={() => setSelectedRoomForTranscripts(room)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </SidebarInset>

      {/* Room Details Dialog */}
      <RoomDetailsDialog
        room={selectedRoomForDetails}
        token={token}
        open={Boolean(selectedRoomForDetails)}
        onOpenChange={(open) => !open && setSelectedRoomForDetails(null)}
        onApprove={handleApproveRoom}
        onReject={(room) => setSelectedRoomForReject(room)}
        onMonitorLive={(room) => setSelectedRoomForTranscripts(room)}
      />

      {/* Reject Reason Dialog */}
      <RejectReasonDialog
        room={selectedRoomForReject}
        open={Boolean(selectedRoomForReject)}
        onOpenChange={(open) => !open && setSelectedRoomForReject(null)}
        onConfirmReject={handleConfirmReject}
      />

      {/* User Details Dialog */}
      <UserDetailsDialog
        userId={selectedUserForDetails}
        token={token}
        open={Boolean(selectedUserForDetails)}
        onOpenChange={(open) => !open && setSelectedUserForDetails(null)}
        onRoleChanged={fetchDashboardData}
      />

      {/* Real-time Transcripts Stream Panel */}
      {selectedRoomForTranscripts && (
        <TranscriptPanel
          room={selectedRoomForTranscripts}
          token={token}
          onClose={() => setSelectedRoomForTranscripts(null)}
        />
      )}
    </SidebarProvider>
  );
}
