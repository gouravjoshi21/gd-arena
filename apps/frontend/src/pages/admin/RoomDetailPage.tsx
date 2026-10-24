import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { RejectReasonDialog } from "@/components/admin/RejectReasonDialog";
import { ArrowLeftIcon, Clock, CheckCircle2, XCircle, Copy, Check, Users, Timer, Radio, Trophy } from "lucide-react";
import { adminApi, type AdminRoom } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export function RoomDetailPage() {
  const { roomCode } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [room, setRoom] = useState<AdminRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const token = localStorage.getItem("accessToken") || undefined;

  const fetchRoom = useCallback(async () => {
    if (!token || !roomCode) return;
    setLoading(true);
    try {
      const res = await adminApi.getRoomDetails(roomCode, token);
      if (res.success && res.data) {
        setRoom(res.data.room || res.data);
      }
    } finally {
      setLoading(false);
    }
  }, [token, roomCode]);

  useEffect(() => {
    fetchRoom();
  }, [fetchRoom]);

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
    } else if (currentUser && currentUser.role !== "ADMIN") {
      navigate("/profile", { replace: true });
    }
  }, [token, currentUser, navigate]);

  const handleCopy = () => {
    if (room?.code) {
      navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleApprove = async () => {
    if (!token || !room) return;
    const res = await adminApi.reviewApproval(room.code, { action: "APPROVE" }, token);
    if (res.success) {
      fetchRoom();
    }
  };

  const handleConfirmReject = async (code: string, reason: string) => {
    if (!token) return;
    const res = await adminApi.reviewApproval(code, { action: "REJECT", reason }, token);
    if (res.success) {
      fetchRoom();
      setShowRejectDialog(false);
    }
  };

  if (loading) {
    return (
      <SidebarProvider>
        <AppSidebar activeTab="rooms" />
        <SidebarInset>
          <SiteHeader activeTabTitle="Room Details" />
          <div className="flex flex-1 items-center justify-center">
            <p className="text-sm text-muted-foreground">Loading room details...</p>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  if (!room) {
    return (
      <SidebarProvider>
        <AppSidebar activeTab="rooms" />
        <SidebarInset>
          <SiteHeader activeTabTitle="Room Details" />
          <div className="flex flex-1 items-center justify-center flex-col gap-3">
            <p className="text-sm text-muted-foreground">Room not found.</p>
            <Button variant="outline" size="sm" onClick={() => navigate("/dashboard")}>
              Return to Dashboard
            </Button>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar activeTab="rooms" />
      <SidebarInset>
        <SiteHeader activeTabTitle="Room Details" />
        <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
          {/* Back button */}
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              className="w-fit"
              onClick={() => navigate("/dashboard")}
            >
              <ArrowLeftIcon className="mr-1.5 h-3.5 w-3.5" />
              Back to Dashboard
            </Button>

            {room.status === "ACTIVE" && (
              <Badge variant="outline" className="text-green-500 border-green-500/30 gap-1.5 py-1 px-3">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                Live in progress
              </Badge>
            )}
          </div>

          {/* Room Info Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-xl">{room.name}</CardTitle>
                  <CardDescription className="mt-1">
                    {room.topic || "No topic specified"}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {room.status === "COMPLETED" && (
                    <Button
                      size="sm"
                      className="bg-violet-600 hover:bg-violet-500 text-white gap-1.5 shadow-sm text-xs font-medium"
                      asChild
                    >
                      <Link to={`/room/${room.code}/results`}>
                        <Trophy className="h-3.5 w-3.5" />
                        View Results
                      </Link>
                    </Button>
                  )}
                  <Badge variant="outline" className="text-muted-foreground">
                    {room.status === "ACTIVE" && <Radio className="mr-1 h-3 w-3" />}
                    {room.status}
                  </Badge>
                  <Badge variant="outline" className="text-muted-foreground">
                    {room.approvalStatus === "APPROVED" && <CheckCircle2 className="mr-1 h-3 w-3 fill-green-500 dark:fill-green-400" />}
                    {room.approvalStatus === "PENDING" && <Clock className="mr-1 h-3 w-3" />}
                    {room.approvalStatus === "REJECTED" && <XCircle className="mr-1 h-3 w-3" />}
                    {room.approvalStatus}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="pt-6">
              <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground">Room Code</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-sm font-medium">{room.code}</span>
                    <button onClick={handleCopy} className="text-muted-foreground hover:text-foreground">
                      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    </button>
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Timer className="h-3 w-3" /> Duration
                  </span>
                  <span className="text-sm font-medium">{room.duration || 30} min</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Users className="h-3 w-3" /> Participants
                  </span>
                  <span className="text-sm font-medium tabular-nums">
                    {room._count?.participants || room.participants?.length || 0}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground">Host</span>
                  <span className="text-sm font-medium">
                    {room.host ? (
                      <Link
                        to={`/dashboard/users/${room.host.id}`}
                        className="hover:underline text-primary"
                      >
                        {room.host.name}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </span>
                </div>
              </div>

              {/* Action buttons for pending rooms */}
              {room.approvalStatus === "PENDING" && (
                <div className="mt-6 flex items-center gap-2">
                  <Button size="sm" onClick={handleApprove}>
                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                    Approve Room
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowRejectDialog(true)}
                  >
                    <XCircle className="mr-1.5 h-3.5 w-3.5" />
                    Reject Room
                  </Button>
                </div>
              )}

              {room.rejectionReason && (
                <div className="mt-6 rounded-lg border border-dashed p-4">
                  <p className="text-xs text-muted-foreground font-medium">Rejection Reason</p>
                  <p className="mt-1 text-sm text-destructive">{room.rejectionReason}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Participants Table */}
          {room.participants && room.participants.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Participants</CardTitle>
                <CardDescription>
                  Members participating in this discussion
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-hidden rounded-b-lg border-t">
                  <Table>
                    <TableHeader className="bg-muted">
                      <TableRow>
                        <TableHead>User ID</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Joined At</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {room.participants.map((p) => {
                        const pUserId = p.user?.id;
                        return (
                          <TableRow key={p.id}>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {pUserId || p.id}
                            </TableCell>
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-2.5">
                                <Avatar className="size-7 rounded-full border border-border shrink-0">
                                  {p.user?.avatarUrl && (
                                    <AvatarImage src={p.user.avatarUrl} alt={p.user?.name || "Participant"} className="object-cover rounded-full" />
                                  )}
                                  <AvatarFallback className="text-[10px] font-semibold bg-primary/10 text-primary">
                                    {(p.user?.name || "U").slice(0, 2).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                {pUserId ? (
                                  <Link
                                    to={`/dashboard/users/${pUserId}`}
                                    className="hover:underline"
                                  >
                                    {p.user?.name || "—"}
                                  </Link>
                                ) : (
                                  p.user?.name || "—"
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {p.user?.email || "—"}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-muted-foreground text-xs">
                                {p.role}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {p.joinedAt ? new Date(p.joinedAt).toLocaleString() : "—"}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {room.status === "COMPLETED" && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="text-violet-400 hover:text-violet-300 border-violet-500/20 hover:border-violet-500/40 text-xs"
                                  >
                                    <Link to={`/room/${room.code}/results?participant=${p.user?.email || p.user?.name || p.id}`}>
                                      <Trophy className="mr-1 h-3.5 w-3.5 text-violet-400" />
                                      View Result
                                    </Link>
                                  </Button>
                                )}
                                {pUserId && (
                                  <Button variant="ghost" size="sm" asChild>
                                    <Link to={`/dashboard/users/${pUserId}`}>
                                      View User
                                    </Link>
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </SidebarInset>

      <RejectReasonDialog
        room={room}
        open={showRejectDialog}
        onOpenChange={setShowRejectDialog}
        onConfirmReject={handleConfirmReject}
      />
    </SidebarProvider>
  );
}
