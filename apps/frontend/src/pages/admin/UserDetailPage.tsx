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
import { ArrowLeftIcon, Shield, Mail, Calendar, UsersIcon, DoorOpen, ExternalLink, Trophy } from "lucide-react";
import { adminApi, type AdminUser } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export function UserDetailPage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [togglingRole, setTogglingRole] = useState(false);
  const token = localStorage.getItem("accessToken") || undefined;

  const fetchUser = useCallback(async () => {
    if (!token || !userId) return;
    setLoading(true);
    try {
      const res = await adminApi.getUserDetails(Number(userId), token);
      if (res.success && res.data) {
        setUser(res.data.user || res.data);
      }
    } finally {
      setLoading(false);
    }
  }, [token, userId]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
    } else if (currentUser && currentUser.role !== "ADMIN") {
      navigate("/profile", { replace: true });
    }
  }, [token, currentUser, navigate]);

  const handleToggleRole = async () => {
    if (!user || !token) return;
    const targetRole = user.role === "ADMIN" ? "USER" : "ADMIN";
    setTogglingRole(true);
    try {
      const res = await adminApi.updateUserRole(user.id, targetRole, token);
      if (res.success) {
        setUser((prev) =>
          prev ? { ...prev, role: targetRole === "USER" ? null : "ADMIN" } : null
        );
      }
    } finally {
      setTogglingRole(false);
    }
  };

  if (loading) {
    return (
      <SidebarProvider>
        <AppSidebar activeTab="users" />
        <SidebarInset>
          <SiteHeader activeTabTitle="User Details" />
          <div className="flex flex-1 items-center justify-center">
            <p className="text-sm text-muted-foreground">Loading user details...</p>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  if (!user) {
    return (
      <SidebarProvider>
        <AppSidebar activeTab="users" />
        <SidebarInset>
          <SiteHeader activeTabTitle="User Details" />
          <div className="flex flex-1 items-center justify-center flex-col gap-3">
            <p className="text-sm text-muted-foreground">User not found.</p>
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
      <AppSidebar activeTab="users" />
      <SidebarInset>
        <SiteHeader activeTabTitle="User Details" />
        <div className="flex flex-1 flex-col gap-6 p-4 lg:p-6">
          {/* Top Actions */}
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

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                asChild
              >
                <Link to={`/profile/${user.id}`}>
                  <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                  Public Profile
                </Link>
              </Button>
              <Button
                variant={user.role === "ADMIN" ? "destructive" : "default"}
                size="sm"
                onClick={handleToggleRole}
                disabled={togglingRole}
              >
                <Shield className="mr-1.5 h-3.5 w-3.5" />
                {user.role === "ADMIN" ? "Demote to Member" : "Make Admin"}
              </Button>
            </div>
          </div>

          {/* User Info Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <Avatar className="size-14 rounded-full border border-border shrink-0 shadow-md">
                    {user.avatarUrl && (
                      <AvatarImage src={user.avatarUrl} alt={user.name} className="object-cover rounded-full" />
                    )}
                    <AvatarFallback className="text-lg font-bold bg-primary/10 text-primary">
                      {user.name.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-xl">{user.name}</CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-1">
                      <Mail className="h-3.5 w-3.5" />
                      {user.email}
                    </CardDescription>
                  </div>
                </div>
                <Badge variant="outline">
                  {user.role === "ADMIN" && <Shield className="mr-1 h-3 w-3" />}
                  {user.role === "ADMIN" ? "Admin" : "Member"}
                </Badge>
              </div>
            </CardHeader>
            <Separator />
            <CardContent className="pt-6">
              <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground">User ID</span>
                  <span className="font-mono text-sm font-medium">{user.id}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> Joined
                  </span>
                  <span className="text-sm font-medium">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <DoorOpen className="h-3 w-3" /> Rooms Hosted
                  </span>
                  <span className="text-sm font-medium tabular-nums">
                    {user._count?.rooms || user.rooms?.length || 0}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <UsersIcon className="h-3 w-3" /> GDs Joined
                  </span>
                  <span className="text-sm font-medium tabular-nums">
                    {user._count?.participants || user.participants?.length || 0}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* User's Hosted Rooms */}
          {user.rooms && user.rooms.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Hosted Rooms</CardTitle>
                <CardDescription>
                  Rooms created by this user
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-hidden rounded-b-lg border-t">
                  <Table>
                    <TableHeader className="bg-muted">
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Approval</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {user.rooms.map((room) => (
                        <TableRow key={room.id}>
                          <TableCell className="font-mono text-xs">
                            <Link
                              to={`/dashboard/rooms/${room.code}`}
                              className="font-medium hover:underline text-primary"
                            >
                              {room.code}
                            </Link>
                          </TableCell>
                          <TableCell className="font-medium">
                            <Link
                              to={`/dashboard/rooms/${room.code}`}
                              className="hover:underline"
                            >
                              {room.name}
                            </Link>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-muted-foreground">
                              {room.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-muted-foreground">
                              {room.approvalStatus}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {new Date(room.createdAt).toLocaleDateString()}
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
                                  <Link to={`/room/${room.code}/results`}>
                                    <Trophy className="mr-1 h-3.5 w-3.5 text-violet-400" />
                                    Results
                                  </Link>
                                </Button>
                              )}
                              <Button variant="ghost" size="sm" asChild>
                                <Link to={`/dashboard/rooms/${room.code}`}>
                                  View Room
                                </Link>
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Hosted Rooms</CardTitle>
                <CardDescription>
                  This member has not created any discussion rooms yet.
                </CardDescription>
              </CardHeader>
            </Card>
          )}

          {/* User's Joined Discussions */}
          {user.participants && user.participants.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Joined Discussion Rooms</CardTitle>
                <CardDescription>
                  Discussions where this member participated
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-hidden rounded-b-lg border-t">
                  <Table>
                    <TableHeader className="bg-muted">
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead>Room Name</TableHead>
                        <TableHead>Topic</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Joined At</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {user.participants.map((p) => {
                        const r = p.room;
                        return (
                          <TableRow key={p.id}>
                            <TableCell className="font-mono text-xs">
                              {r ? (
                                <Link
                                  to={`/dashboard/rooms/${r.code}`}
                                  className="font-medium hover:underline text-primary"
                                >
                                  {r.code}
                                </Link>
                              ) : (
                                "—"
                              )}
                            </TableCell>
                            <TableCell className="font-medium">
                              {r ? (
                                <Link
                                  to={`/dashboard/rooms/${r.code}`}
                                  className="hover:underline"
                                >
                                  {r.name}
                                </Link>
                              ) : (
                                "Archived Discussion"
                              )}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                              {r?.topic || "—"}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-xs">
                                {p.role}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={`text-xs ${
                                  p.status === "ACTIVE"
                                    ? "border-emerald-500/40 text-emerald-400 bg-emerald-500/10"
                                    : "text-muted-foreground"
                                }`}
                              >
                                {p.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {p.joinedAt ? new Date(p.joinedAt).toLocaleString() : "—"}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {r && r.status === "COMPLETED" && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="text-violet-400 hover:text-violet-300 border-violet-500/20 hover:border-violet-500/40 text-xs"
                                  >
                                    <Link to={`/room/${r.code}/results?participant=${user.email || user.name || user.id}`}>
                                      <Trophy className="mr-1 h-3.5 w-3.5 text-violet-400" />
                                      Results
                                    </Link>
                                  </Button>
                                )}
                                {r && (
                                  <Button variant="ghost" size="sm" asChild>
                                    <Link to={`/dashboard/rooms/${r.code}`}>
                                      View Room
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
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Joined Discussion Rooms</CardTitle>
                <CardDescription>
                  This member has not joined any other discussion rooms yet.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
