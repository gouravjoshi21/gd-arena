import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Calendar,
  Clock,
  Shield,
  Video,
  Users,
  Copy,
  Check,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Plus,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Trophy,
} from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { authApi, adminApi, type AdminUser } from "@/lib/api";

function PaginationControl({
  currentPage,
  totalPages,
  totalItems,
  startIndex,
  pageSize,
  itemLabel,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  pageSize: number;
  itemLabel: string;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  const getPageNumbers = () => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | "ellipsis")[] = [1];
    if (currentPage > 3) {
      pages.push("ellipsis");
    }
    const start = Math.max(2, currentPage - 1);
    const end = Math.min(totalPages - 1, currentPage + 1);
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    if (currentPage < totalPages - 2) {
      pages.push("ellipsis");
    }
    pages.push(totalPages);
    return pages;
  };

  const pages = getPageNumbers();

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-white/10 text-xs text-zinc-400">
      <div>
        Showing <span className="text-white font-medium">{startIndex + 1}</span> to{" "}
        <span className="text-white font-medium">
          {Math.min(startIndex + pageSize, totalItems)}
        </span>{" "}
        of <span className="text-white font-medium">{totalItems}</span> {itemLabel}
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="h-8 px-2.5 text-xs border-white/10 text-zinc-300 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5 mr-1" /> Prev
        </Button>

        <div className="flex items-center gap-1 px-1">
          {pages.map((p, idx) =>
            p === "ellipsis" ? (
              <span key={`ellipsis-${idx}`} className="px-1.5 text-zinc-600">
                •••
              </span>
            ) : (
              <Button
                key={p}
                variant={p === currentPage ? "default" : "ghost"}
                size="sm"
                onClick={() => onPageChange(p)}
                className={`h-8 w-8 p-0 text-xs rounded-lg ${
                  p === currentPage
                    ? "bg-violet-600 text-white hover:bg-violet-500 shadow-xs"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {p}
              </Button>
            )
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="h-8 px-2.5 text-xs border-white/10 text-zinc-300 hover:text-white hover:bg-white/5 rounded-lg disabled:opacity-40"
        >
          Next <ChevronRight className="h-3.5 w-3.5 ml-1" />
        </Button>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { userId } = useParams<{ userId?: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [profileUser, setProfileUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [updatingRole, setUpdatingRole] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("hosted");
  const [hostedPage, setHostedPage] = useState(1);
  const [joinedPage, setJoinedPage] = useState(1);
  const ITEMS_PER_PAGE = 6;

  // If userId is undefined, it's the current user's profile
  const isOwnProfile = !userId || Boolean(currentUser && profileUser && currentUser.id === profileUser.id);
  const isCurrentUserAdmin = currentUser?.role === "ADMIN";

  useEffect(() => {
    const token = localStorage.getItem("accessToken") || undefined;
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setLoading(true);
    const parsedUserId = userId ? parseInt(userId, 10) : undefined;

    authApi
      .getProfile(parsedUserId, token)
      .then((res) => {
        if (res.success && res.data?.user) {
          setProfileUser(res.data.user);
        } else {
          if (res.message?.includes("401") || res.message?.includes("unauthorized")) {
            navigate("/login", { replace: true });
          }
        }
      })
      .catch((err) => {
        console.error("Failed to load profile:", err);
      })
      .finally(() => setLoading(false));
  }, [userId, navigate]);

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleToggleRole = async () => {
    if (!profileUser) return;
    const targetRole = profileUser.role === "ADMIN" ? "USER" : "ADMIN";
    setUpdatingRole(true);
    const token = localStorage.getItem("accessToken") || undefined;
    try {
      const res = await adminApi.updateUserRole(profileUser.id, targetRole, token);
      if (res.success && res.data?.user) {
        setProfileUser((prev) => (prev && res.data?.user ? { ...prev, role: res.data.user.role } : null));
      }
    } finally {
      setUpdatingRole(false);
    }
  };

  const hostedRooms = profileUser?.rooms || [];
  const totalHostedPages = Math.max(1, Math.ceil(hostedRooms.length / ITEMS_PER_PAGE));
  const validHostedPage = Math.min(hostedPage, totalHostedPages);
  const startHostedIndex = (validHostedPage - 1) * ITEMS_PER_PAGE;
  const currentHostedRooms = hostedRooms.slice(startHostedIndex, startHostedIndex + ITEMS_PER_PAGE);

  const joinedParticipants = profileUser?.participants || [];
  const totalJoinedPages = Math.max(1, Math.ceil(joinedParticipants.length / ITEMS_PER_PAGE));
  const validJoinedPage = Math.min(joinedPage, totalJoinedPages);
  const startJoinedIndex = (validJoinedPage - 1) * ITEMS_PER_PAGE;
  const currentJoinedParticipants = joinedParticipants.slice(startJoinedIndex, startJoinedIndex + ITEMS_PER_PAGE);

  return (
    <div className="flex min-h-screen flex-col bg-[#0b0a0e] bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat text-[#fafafa] selection:bg-indigo-500/30 selection:text-white relative">
      {/* Ambient gradient top aura */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(120,58,237,0.12),transparent_70%)] -z-10" />

      <Header />

      <main className="flex-1 container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 max-w-6xl">
        {/* Navigation Breadcrumb / Top Bar */}
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(-1)}
            className="text-xs text-zinc-400 hover:text-white hover:bg-white/5 gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Button>

          {isCurrentUserAdmin && (
            <Link to="/dashboard">
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1.5 border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20 hover:text-white shadow-xs"
              >
                <Shield className="h-3.5 w-3.5 text-violet-400" />
                Admin Dashboard
              </Button>
            </Link>
          )}
        </div>

        {loading ? (
          <div className="py-28 flex flex-col items-center justify-center text-center gap-3">
            <div className="size-9 animate-spin rounded-full border-2 border-violet-500 border-t-transparent shadow-lg shadow-violet-500/20" />
            <p className="text-sm text-zinc-400 font-medium">Loading profile details...</p>
          </div>
        ) : !profileUser ? (
          <div className="py-24 text-center rounded-3xl border border-white/10 bg-[#12111a]/80 backdrop-blur-xl p-8 max-w-lg mx-auto shadow-2xl">
            <div className="size-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 mx-auto flex items-center justify-center mb-4">
              <XCircle className="size-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">User Not Found</h3>
            <p className="text-xs text-zinc-400 mb-6">The requested member profile could not be located.</p>
            <Button
              onClick={() => navigate("/")}
              className="bg-violet-600 hover:bg-violet-500 text-white text-xs px-4"
            >
              Return Home
            </Button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* User Profile Hero Card */}
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#12111a]/85 backdrop-blur-xl p-6 sm:p-8 shadow-2xl shadow-purple-950/20">
              {/* Background gradient decorative glow */}
              <div className="absolute top-0 right-0 w-[420px] h-[420px] bg-gradient-to-bl from-violet-600/20 via-indigo-500/10 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />
              <div className="absolute bottom-0 left-10 w-[240px] h-[240px] bg-indigo-600/10 rounded-full blur-2xl pointer-events-none -z-10" />

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="size-20 sm:size-24 rounded-full border-2 border-white/20 shrink-0 bg-white/[0.04] flex items-center justify-center overflow-hidden shadow-xl ring-2 ring-violet-500/30">
                    {(profileUser.avatarUrl || (isOwnProfile && currentUser?.avatarUrl)) ? (
                      <img
                        src={profileUser.avatarUrl || currentUser?.avatarUrl || ""}
                        alt={profileUser.name}
                        referrerPolicy="no-referrer"
                        className="size-full object-cover rounded-full"
                      />
                    ) : (
                      <span className="text-2xl sm:text-3xl font-semibold text-zinc-200">
                        {(profileUser.name || "U").slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-white/95 to-zinc-300 bg-clip-text text-transparent">
                        {profileUser.name}
                      </h1>
                      {profileUser.role === "ADMIN" ? (
                        <Badge
                          variant="outline"
                          className="border-violet-500/40 text-violet-300 bg-violet-500/15 font-semibold text-xs px-2.5 py-0.5 rounded-full shadow-xs flex items-center gap-1"
                        >
                          <Shield className="h-3 w-3 text-violet-400" /> Administrator
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-indigo-500/30 text-indigo-300 bg-indigo-500/15 font-medium text-xs px-2.5 py-0.5 rounded-full"
                        >
                          Member
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-400 mt-1 font-mono">{profileUser.email}</p>
                    <div className="flex items-center gap-3 text-xs text-zinc-500 mt-2 flex-wrap">
                      <span className="flex items-center gap-1 text-zinc-400">
                        <Calendar className="h-3.5 w-3.5 text-violet-400" /> Member since {new Date(profileUser.createdAt).toLocaleDateString()}
                      </span>
                      <span>•</span>
                      <span className="font-mono text-zinc-400">ID #{profileUser.id}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 w-full sm:w-auto">
                  {isOwnProfile && (
                    <Link to="/create-room" className="w-full sm:w-auto">
                      <Button
                        size="sm"
                        className="w-full sm:w-auto bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-medium gap-1.5 text-xs h-9 shadow-md shadow-violet-950/40 rounded-xl"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Create Discussion
                      </Button>
                    </Link>
                  )}

                  {isCurrentUserAdmin && !isOwnProfile && (
                    <Button
                      variant={profileUser.role === "ADMIN" ? "outline" : "default"}
                      size="sm"
                      className={
                        profileUser.role === "ADMIN"
                          ? "text-rose-400 border-rose-500/30 hover:bg-rose-500/10 text-xs rounded-xl"
                          : "bg-violet-600 hover:bg-violet-500 text-white text-xs rounded-xl"
                      }
                      disabled={updatingRole}
                      onClick={handleToggleRole}
                    >
                      {updatingRole
                        ? "Saving..."
                        : profileUser.role === "ADMIN"
                        ? "Demote to User"
                        : "Promote to Admin"}
                    </Button>
                  )}
                </div>
              </div>

              {/* Quick Stat Counters */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-8 pt-6 border-t border-white/10">
                <div
                  onClick={() => setActiveTab("hosted")}
                  className={`rounded-2xl border p-3.5 sm:p-4 transition-all cursor-pointer select-none ${
                    activeTab === "hosted"
                      ? "border-violet-500/50 bg-violet-500/10 shadow-lg shadow-violet-950/30 ring-1 ring-violet-500/30"
                      : "border-white/5 bg-white/[0.03] hover:border-violet-500/30"
                  }`}
                >
                  <div className="text-[11px] sm:text-xs flex items-center gap-1.5 font-medium">
                    <div className="size-6 rounded-lg bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-400 shrink-0">
                      <Video className="size-3.5" />
                    </div>
                    <span className="text-white font-medium">Hosted</span>
                  </div>
                  <div className="text-xl sm:text-2xl font-bold mt-2 text-white">
                    {profileUser.rooms?.length ?? profileUser._count?.rooms ?? 0}
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab("joined")}
                  className={`rounded-2xl border p-3.5 sm:p-4 transition-all cursor-pointer select-none ${
                    activeTab === "joined"
                      ? "border-violet-500/50 bg-violet-500/10 shadow-lg shadow-violet-950/30 ring-1 ring-violet-500/30"
                      : "border-white/5 bg-white/[0.03] hover:border-emerald-500/30"
                  }`}
                >
                  <div className="text-[11px] sm:text-xs flex items-center gap-1.5 font-medium">
                    <div className="size-6 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                      <Users className="size-3.5" />
                    </div>
                    <span className="text-white font-medium">Participated</span>
                  </div>
                  <div className="text-xl sm:text-2xl font-bold mt-2 text-white">
                    {profileUser.participants?.length ?? profileUser._count?.participants ?? 0}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5 sm:p-4 hover:border-sky-500/30 transition-colors">
                  <div className="text-[11px] sm:text-xs flex items-center gap-1.5 font-medium">
                    <div className="size-6 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0">
                      <Clock className="size-3.5" />
                    </div>
                    <span className="text-white font-medium">Active GDs</span>
                  </div>
                  <div className="text-xl sm:text-2xl font-bold mt-2 text-white">
                    {profileUser.rooms?.filter((r) => r.status === "ACTIVE").length || 0}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5 sm:p-4 hover:border-amber-500/30 transition-colors">
                  <div className="text-[11px] sm:text-xs flex items-center gap-1.5 font-medium">
                    <div className="size-6 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                      <CheckCircle2 className="size-3.5" />
                    </div>
                    <span className="text-white font-medium">Approved</span>
                  </div>
                  <div className="text-xl sm:text-2xl font-bold mt-2 text-white">
                    {profileUser.rooms?.filter((r) => r.approvalStatus === "APPROVED").length || 0}
                  </div>
                </div>
              </div>
            </div>

            {/* User Discussion Rooms History Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex flex-col gap-6 pt-3">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <TabsList className="!h-auto w-full sm:w-auto inline-flex items-center gap-2.5 bg-[#12111a]/95 border border-white/10 p-1.5 rounded-2xl shadow-xl">
                  <TabsTrigger
                    value="hosted"
                    className="!h-auto flex-1 sm:flex-initial rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold !text-white transition-all cursor-pointer data-[state=active]:bg-violet-600 data-[state=active]:!text-white data-[state=active]:shadow-lg hover:!text-white hover:bg-white/5 dark:!text-white dark:data-[state=active]:!text-white"
                  >
                    <span className="text-white font-semibold flex items-center gap-2">
                      <span>Hosted</span>
                      <span className="px-2 py-0.5 text-xs rounded-full bg-white/10 text-white font-medium">
                        {profileUser.rooms?.length || 0}
                      </span>
                    </span>
                  </TabsTrigger>
                  <TabsTrigger
                    value="joined"
                    className="!h-auto flex-1 sm:flex-initial rounded-xl px-5 py-2.5 text-xs sm:text-sm font-semibold !text-white transition-all cursor-pointer data-[state=active]:bg-violet-600 data-[state=active]:!text-white data-[state=active]:shadow-lg hover:!text-white hover:bg-white/5 dark:!text-white dark:data-[state=active]:!text-white"
                  >
                    <span className="text-white font-semibold flex items-center gap-2">
                      <span>Participated</span>
                      <span className="px-2 py-0.5 text-xs rounded-full bg-white/10 text-white font-medium">
                        {profileUser.participants?.length || 0}
                      </span>
                    </span>
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* 1. Hosted Discussions */}
              <TabsContent value="hosted" className="w-full space-y-4 outline-none">
                {!profileUser.rooms || profileUser.rooms.length === 0 ? (
                  <Card className="border border-dashed border-white/10 bg-[#12111a]/60 rounded-3xl">
                    <CardContent className="py-14 text-center text-zinc-400 text-sm">
                      <div className="size-12 rounded-2xl bg-white/5 border border-white/10 text-zinc-400 mx-auto flex items-center justify-center mb-3">
                        <Video className="h-6 w-6" />
                      </div>
                      <p className="font-semibold text-white">No hosted discussions yet</p>
                      <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
                        This member has not created any group discussion sessions.
                      </p>
                      {isOwnProfile && (
                        <Link to="/create-room">
                          <Button size="sm" className="mt-4 gap-1.5 text-xs bg-violet-600 hover:bg-violet-500 text-white rounded-xl">
                            <Plus className="h-3.5 w-3.5" /> Create First Room
                          </Button>
                        </Link>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {currentHostedRooms.map((room) => {
                        const isPending = room.approvalStatus === "PENDING";
                        const isApproved = room.approvalStatus === "APPROVED";
                        const isRejected = room.approvalStatus === "REJECTED";

                        return (
                          <div
                            key={room.id}
                            className="rounded-2xl border border-white/10 bg-[#14131d]/90 hover:bg-[#181724]/90 backdrop-blur-md p-5 transition-all duration-300 hover:border-violet-500/40 hover:shadow-xl hover:shadow-violet-950/30 flex flex-col justify-between group"
                          >
                            <div>
                              {/* Card Top: Code Pill & Status Badges */}
                              <div className="flex items-start justify-between gap-2 mb-3">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-violet-500/10 border border-violet-500/25 text-violet-300">
                                    {room.code}
                                  </span>
                                  {room.status !== "COMPLETED" && (
                                    <button
                                      onClick={() => handleCopyCode(room.code)}
                                      className="text-zinc-400 hover:text-white transition-colors p-1 rounded-md hover:bg-white/5"
                                      title="Copy Code"
                                    >
                                      {copiedCode === room.code ? (
                                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                                      ) : (
                                        <Copy className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                  {isApproved && (
                                    <Badge variant="outline" className="border-emerald-500/40 text-emerald-400 bg-emerald-500/15 text-[10px] px-2 py-0.5 rounded-full">
                                      <CheckCircle2 className="h-2.5 w-2.5 mr-1" /> Approved
                                    </Badge>
                                  )}
                                  {isPending && (
                                    <Badge variant="outline" className="border-amber-500/40 text-amber-300 bg-amber-500/15 text-[10px] px-2 py-0.5 rounded-full animate-pulse">
                                      <Clock className="h-2.5 w-2.5 mr-1" /> Awaiting Review
                                    </Badge>
                                  )}
                                  {isRejected && (
                                    <Badge variant="outline" className="border-rose-500/40 text-rose-400 bg-rose-500/15 text-[10px] px-2 py-0.5 rounded-full">
                                      <XCircle className="h-2.5 w-2.5 mr-1" /> Rejected
                                    </Badge>
                                  )}
                                  <Badge
                                    variant="secondary"
                                    className={`text-[10px] px-2 py-0.5 rounded-full ${
                                      room.status === "ACTIVE"
                                        ? "bg-sky-500/15 text-sky-300 border border-sky-500/30"
                                        : "bg-white/5 text-zinc-400 border border-white/5"
                                    }`}
                                  >
                                    {room.status}
                                  </Badge>
                                </div>
                              </div>

                              <h3 className="text-base font-bold text-white group-hover:text-violet-300 transition-colors line-clamp-1">
                                {room.name}
                              </h3>
                              <p className="text-xs text-zinc-400 line-clamp-2 mt-1">
                                {room.topic}
                              </p>
                            </div>

                            {/* Card Bottom Meta & Action */}
                            <div className="flex items-center justify-between text-xs text-zinc-400 border-t border-white/10 pt-3 mt-4">
                              <div className="flex items-center gap-2.5 text-[11px]">
                                <span>{room.duration} min</span>
                                <span>•</span>
                                <span>{new Date(room.createdAt).toLocaleDateString()}</span>
                              </div>

                              {room.status === "COMPLETED" ? (
                                <Link to={`/room/${room.code}/results`}>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 text-xs text-violet-300 hover:text-white hover:bg-violet-500/20 gap-1.5 px-2.5 rounded-lg"
                                  >
                                    <Trophy className="h-3 w-3 text-violet-400" />
                                    <span>See Result</span>
                                  </Button>
                                </Link>
                              ) : (
                                <Link to={`/room/${room.code}`}>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 text-xs text-violet-300 hover:text-white hover:bg-violet-500/20 gap-1 px-2.5 rounded-lg"
                                  >
                                    <span>Enter Room</span>
                                    <ArrowUpRight className="h-3 w-3" />
                                  </Button>
                                </Link>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <PaginationControl
                      currentPage={validHostedPage}
                      totalPages={totalHostedPages}
                      totalItems={hostedRooms.length}
                      startIndex={startHostedIndex}
                      pageSize={ITEMS_PER_PAGE}
                      itemLabel="discussions"
                      onPageChange={setHostedPage}
                    />
                  </div>
                )}
              </TabsContent>

              {/* 2. Participated Discussions */}
              <TabsContent value="joined" className="w-full space-y-4 outline-none">
                {!profileUser.participants || profileUser.participants.length === 0 ? (
                  <Card className="border border-dashed border-white/10 bg-[#12111a]/60 rounded-3xl">
                    <CardContent className="py-14 text-center text-zinc-400 text-sm">
                      <div className="size-12 rounded-2xl bg-white/5 border border-white/10 text-zinc-400 mx-auto flex items-center justify-center mb-3">
                        <Users className="h-6 w-6" />
                      </div>
                      <p className="font-semibold text-white">No joined discussions</p>
                      <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
                        This member has not participated in other group discussions yet.
                      </p>
                      {isOwnProfile && (
                        <Link to="/join-room">
                          <Button
                            size="sm"
                            variant="outline"
                            className="mt-4 gap-1.5 text-xs border-violet-500/30 text-violet-300 hover:bg-violet-500/10 rounded-xl"
                          >
                            Join with Room Code
                          </Button>
                        </Link>
                      )}
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {currentJoinedParticipants.map((p) => {
                        const roomCode = p.room?.code;
                        return (
                          <div
                            key={p.id}
                            className="rounded-2xl border border-white/10 bg-[#14131d]/90 hover:bg-[#181724]/90 backdrop-blur-md p-5 transition-all duration-300 hover:border-violet-500/40 hover:shadow-xl hover:shadow-violet-950/30 flex flex-col justify-between group"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2 mb-3">
                                {roomCode ? (
                                  <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/25 text-indigo-300">
                                    {roomCode}
                                  </span>
                                ) : (
                                  <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-white/5 text-zinc-500">
                                    Archived Room
                                  </span>
                                )}
                                <div className="flex items-center gap-1.5">
                                  <Badge variant="outline" className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full border-white/10 text-zinc-300 bg-white/5">
                                    {p.role}
                                  </Badge>
                                  <Badge
                                    variant="secondary"
                                    className={`text-[10px] px-2 py-0.5 rounded-full ${
                                      p.status === "ACTIVE"
                                        ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                        : "bg-white/5 text-zinc-400 border border-white/5"
                                    }`}
                                  >
                                    {p.status}
                                  </Badge>
                                </div>
                              </div>

                              <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors line-clamp-1">
                                {p.room?.name || "Group Discussion Session"}
                              </h3>
                              <p className="text-xs text-zinc-400 line-clamp-2 mt-1">
                                {p.room?.topic || "Topic discussion details"}
                              </p>
                            </div>

                            <div className="flex items-center justify-between text-xs text-zinc-400 border-t border-white/10 pt-3 mt-4">
                              <span className="text-[11px]">Joined {new Date(p.joinedAt).toLocaleDateString()}</span>
                              {roomCode ? (
                                p.room?.status === "COMPLETED" ? (
                                  <Link to={`/room/${roomCode}/results`}>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 text-xs text-violet-300 hover:text-white hover:bg-violet-500/20 gap-1.5 px-2.5 rounded-lg"
                                    >
                                      <Trophy className="h-3 w-3 text-violet-400" />
                                      <span>See Result</span>
                                    </Button>
                                  </Link>
                                ) : (
                                  <Link to={`/room/${roomCode}`}>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 text-xs text-violet-300 hover:text-white hover:bg-violet-500/20 gap-1 px-2.5 rounded-lg"
                                    >
                                      <span>Go to Room</span>
                                      <ArrowUpRight className="h-3 w-3" />
                                    </Button>
                                  </Link>
                                )
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <PaginationControl
                      currentPage={validJoinedPage}
                      totalPages={totalJoinedPages}
                      totalItems={joinedParticipants.length}
                      startIndex={startJoinedIndex}
                      pageSize={ITEMS_PER_PAGE}
                      itemLabel="discussions"
                      onPageChange={setJoinedPage}
                    />
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
