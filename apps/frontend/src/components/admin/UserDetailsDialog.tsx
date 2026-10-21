import { useState, useEffect } from "react";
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Calendar,
  Shield,
  Video,
  Users,
} from "lucide-react";
import { adminApi, type AdminUser } from "@/lib/api";

interface UserDetailsDialogProps {
  userId: number | null;
  token?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRoleChanged?: () => void;
}

export function UserDetailsDialog({
  userId,
  token,
  open,
  onOpenChange,
  onRoleChanged,
}: UserDetailsDialogProps) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(false);
  const [updatingRole, setUpdatingRole] = useState(false);

  useEffect(() => {
    if (!userId || !open) return;
    setLoading(true);
    adminApi
      .getUserDetails(userId, token)
      .then((res) => {
        if (res.success && res.data?.user) {
          setUser(res.data.user);
        }
      })
      .finally(() => setLoading(false));
  }, [userId, open, token]);

  if (!userId) return null;

  const handleToggleRole = async () => {
    if (!user) return;
    const targetRole = user.role === "ADMIN" ? "USER" : "ADMIN";
    setUpdatingRole(true);
    try {
      const res = await adminApi.updateUserRole(user.id, targetRole, token);
      if (res.success && res.data?.user) {
        setUser((prev) => (prev ? { ...prev, role: res.data?.user.role ?? null } : null));
        onRoleChanged?.();
      }
    } finally {
      setUpdatingRole(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center justify-between">
            <span>User Profile & History</span>
            {user?.role === "ADMIN" ? (
              <Badge variant="outline" className="border-primary/50 text-primary bg-primary/10">
                <Shield className="h-3 w-3 mr-1" /> Administrator
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-xs">
                Standard Member
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Complete account summary, created group discussions, and room participation history.
          </DialogDescription>
        </DialogHeader>

        {loading || !user ? (
          <div className="py-8 text-center text-sm text-muted-foreground">Loading user profile...</div>
        ) : (
          <div className="space-y-5 py-2">
            {/* User Info Header Card */}
            <div className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border/60">
              <Avatar className="h-14 w-14 border-2 border-primary/20">
                {user.avatarUrl && (
                  <AvatarImage src={user.avatarUrl} alt={user.name} className="object-cover" />
                )}
                <AvatarFallback className="text-lg bg-primary/10 text-primary font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-base truncate">{user.name}</h3>
                <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1.5">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Joined {new Date(user.createdAt).toLocaleDateString()}
                  </span>
                  <span>•</span>
                  <span>ID #{user.id}</span>
                </div>
              </div>
              <div>
                <Button
                  variant={user.role === "ADMIN" ? "outline" : "default"}
                  size="sm"
                  className={
                    user.role === "ADMIN"
                      ? "text-rose-400 border-rose-500/30 hover:bg-rose-500/10 text-xs"
                      : "bg-primary text-primary-foreground text-xs"
                  }
                  disabled={updatingRole}
                  onClick={handleToggleRole}
                >
                  {updatingRole
                    ? "Updating..."
                    : user.role === "ADMIN"
                    ? "Demote to User"
                    : "Promote to Admin"}
                </Button>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-muted/30 border border-border/40">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Video className="h-4 w-4 text-primary" /> Hosted Discussions
                </div>
                <div className="text-xl font-bold mt-1">
                  {user.rooms?.length ?? user._count?.rooms ?? 0}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-muted/30 border border-border/40">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Users className="h-4 w-4 text-emerald-400" /> Joined Discussions
                </div>
                <div className="text-xl font-bold mt-1">
                  {user.participants?.length ?? user._count?.participants ?? 0}
                </div>
              </div>
            </div>

            {/* Tabs for Hosted Rooms vs Participated Rooms */}
            <Tabs defaultValue="hosted" className="w-full">
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="hosted">
                  Hosted Rooms ({user.rooms?.length || 0})
                </TabsTrigger>
                <TabsTrigger value="joined">
                  Participated Rooms ({user.participants?.length || 0})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="hosted" className="mt-3 space-y-2 max-h-56 overflow-y-auto pr-1">
                {!user.rooms || user.rooms.length === 0 ? (
                  <div className="text-xs text-muted-foreground py-6 text-center bg-muted/10 rounded-lg">
                    This user has not hosted any discussions yet.
                  </div>
                ) : (
                  user.rooms.map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-lg bg-card border border-border/50 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-foreground truncate">{r.name}</div>
                        <div className="text-muted-foreground truncate mt-0.5">{r.topic}</div>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
                          <span className="font-mono bg-muted px-1.5 py-0.2 rounded">{r.code}</span>
                          <span>•</span>
                          <span>{r.duration}m</span>
                          <span>•</span>
                          <span>{new Date(r.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <Badge
                          variant="outline"
                          className={
                            r.approvalStatus === "APPROVED"
                              ? "border-emerald-500/40 text-emerald-400 bg-emerald-500/10 text-[10px]"
                              : r.approvalStatus === "PENDING"
                              ? "border-amber-500/40 text-amber-400 bg-amber-500/10 text-[10px]"
                              : "border-rose-500/40 text-rose-400 bg-rose-500/10 text-[10px]"
                          }
                        >
                          {r.approvalStatus}
                        </Badge>
                        <Badge variant="secondary" className="text-[10px]">
                          {r.status}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </TabsContent>

              <TabsContent value="joined" className="mt-3 space-y-2 max-h-56 overflow-y-auto pr-1">
                {!user.participants || user.participants.length === 0 ? (
                  <div className="text-xs text-muted-foreground py-6 text-center bg-muted/10 rounded-lg">
                    This user has not joined any other discussions yet.
                  </div>
                ) : (
                  user.participants.map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-lg bg-card border border-border/50 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-foreground truncate">{p.room?.name || "Room"}</div>
                        <div className="text-muted-foreground truncate mt-0.5">{p.room?.topic}</div>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
                          <span className="font-mono bg-muted px-1.5 py-0.2 rounded">{p.room?.code}</span>
                          <span>•</span>
                          <span>Joined {new Date(p.joinedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <Badge variant="outline" className="text-[10px] uppercase">
                          {p.role}
                        </Badge>
                        <Badge
                          variant="secondary"
                          className={p.status === "ACTIVE" ? "bg-emerald-500/10 text-emerald-400 text-[10px]" : "text-[10px]"}
                        >
                          {p.status}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
