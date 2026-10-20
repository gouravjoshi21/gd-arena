import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SectionCards } from "@/components/section-cards";
import { ChartAreaInteractive } from "@/components/chart-area-interactive";
import { DataTable } from "@/components/data-table";
import { AdminRoomsTab } from "@/components/admin/AdminRoomsTab";
import { AdminUsersTab } from "@/components/admin/AdminUsersTab";
import { RoomDetailsDialog } from "@/components/admin/RoomDetailsDialog";
import { RejectReasonDialog } from "@/components/admin/RejectReasonDialog";
import { UserDetailsDialog } from "@/components/admin/UserDetailsDialog";
import { RoomCard } from "@/components/admin/RoomCard";
import { TranscriptPanel } from "@/components/admin/TranscriptPanel";
import { Button } from "@/components/ui/button";
import { adminApi, type AdminRoom } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Radio, CheckSquare, RefreshCw } from "lucide-react";
import initialData from "@/app/dashboard/data.json";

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
  const fetchDashboardData = useCallback(() => {
    if (!token || (user && user.role !== "ADMIN")) return;
    setLoadingDashboard(true);
    Promise.all([
      adminApi.getOverview(token),
      adminApi.getAllRooms({}, token),
    ]).then(([overviewRes, roomsRes]) => {
      if (overviewRes.success && overviewRes.data?.metrics) {
        setMetrics(overviewRes.data.metrics);
        setPendingCount(overviewRes.data.metrics.pendingRooms);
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
      setLoadingDashboard(false);
    });
  }, [token, user, navigate]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData, activeTab]);

  // Merge real rooms into the DataTable schema
  const tableData = useMemo(() => {
    const mappedRooms = rooms.map((room) => ({
      id: room.id,
      header: `${room.name} (${room.code})`,
      type: room.topic || "Group Discussion",
      status: room.approvalStatus === "APPROVED" || room.status === "COMPLETED" ? "Done" : "In Process",
      target: String(room._count?.participants || room.participants?.length || 8),
      limit: String(room.duration || 30),
      reviewer: room.host?.name || "Assign reviewer",
      rawRoom: room,
    }));

    return [...mappedRooms, ...initialData];
  }, [rooms]);

  // Fetch live monitor rooms when on transcripts tab
  const fetchMonitorRooms = useCallback(() => {
    if (!token) return;
    setLoadingMonitor(true);
    if (monitorSubTab === "active") {
      adminApi.getActiveRooms(token).then((res) => {
        if (res.success && res.data) setActiveRooms(res.data.rooms);
        setLoadingMonitor(false);
      });
    } else {
      adminApi.getCompletedRooms(token).then((res) => {
        if (res.success && res.data) setCompletedRooms(res.data.rooms);
        setLoadingMonitor(false);
      });
    }
  }, [token, monitorSubTab]);

  useEffect(() => {
    if (activeTab === "transcripts") {
      fetchMonitorRooms();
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
    overview: "Documents",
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
          {/* Overview — Exact Shadcn dashboard-01 block layout */}
          {activeTab === "overview" && (
            <div className="@container/main flex flex-1 flex-col gap-2">
              <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
                <SectionCards
                  metrics={metrics}
                  loading={loadingDashboard}
                />
                <div className="px-4 lg:px-6">
                  <ChartAreaInteractive />
                </div>
                <DataTable
                  data={tableData}
                  onApproveRoom={handleApproveRoom}
                  onRejectRoom={(code) => {
                    const room = rooms.find((r) => r.code === code);
                    if (room) setSelectedRoomForReject(room);
                  }}
                />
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
                    onClick={fetchMonitorRooms}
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
