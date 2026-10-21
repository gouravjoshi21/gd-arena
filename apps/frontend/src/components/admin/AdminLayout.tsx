import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  DoorOpen,
  Users,
  Activity,
  Menu,
  X,
  ShieldCheck,
  ExternalLink,
  PlusCircle,
  LogOut,
  Clock,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/lib/auth-context";

export type AdminTab = "overview" | "rooms" | "users" | "transcripts";

interface AdminLayoutProps {
  children: React.ReactNode;
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  pendingCount?: number;
}

interface NavItem {
  id: AdminTab;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

export function AdminLayout({
  children,
  activeTab,
  onTabChange,
  pendingCount = 0,
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const navItems: NavItem[] = [
    {
      id: "overview",
      label: "Overview",
      icon: <LayoutDashboard size={18} />,
    },
    {
      id: "rooms",
      label: "Rooms & Approvals",
      icon: <DoorOpen size={18} />,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    {
      id: "users",
      label: "Members & Roles",
      icon: <Users size={18} />,
    },
    {
      id: "transcripts",
      label: "Live Monitor",
      icon: <Activity size={18} />,
    },
  ];

  const handleTabChange = (tab: AdminTab) => {
    onTabChange(tab);
    setSidebarOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-card border-r border-border/70 w-64 select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-border/70">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center text-primary">
            <ShieldCheck size={18} />
          </div>
          <div>
            <span className="font-bold text-base tracking-tight text-foreground block">
              GD Arena
            </span>
          </div>
        </Link>
      </div>

      {/* Main Navigation */}
      <div className="flex-1 px-3 py-4 space-y-6 overflow-y-auto">
        <div>
          <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
            Administration
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleTabChange(item.id)}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <div className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                  </div>
                  {item.badge !== undefined && (
                    <Badge
                      variant="secondary"
                      className={cn(
                        "text-[10px] px-1.5 py-0 h-4 min-w-4 flex items-center justify-center rounded-full font-bold",
                        isActive
                          ? "bg-primary-foreground text-primary"
                          : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                      )}
                    >
                      {item.badge}
                    </Badge>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Shortcuts */}
        <div>
          <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
            Platform Links
          </div>
          <div className="space-y-1">
            <Link
              to="/join-room"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <ExternalLink size={15} />
                <span>Join Room</span>
              </div>
            </Link>
            <Link
              to="/create-room"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <PlusCircle size={15} />
                <span>Create Discussion</span>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* User Footer Card */}
      <div className="p-3 border-t border-border/70 bg-muted/20">
        <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-card border border-border/50">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar className="h-8 w-8 border border-primary/20">
              {user?.avatarUrl && (
                <AvatarImage
                  src={user.avatarUrl}
                  alt={user?.name || "Admin"}
                  className="object-cover"
                />
              )}
              <AvatarFallback className="text-xs bg-primary/10 text-primary font-bold">
                {user?.name?.charAt(0).toUpperCase() || "A"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="font-semibold text-xs truncate text-foreground">
                {user?.name || "Admin"}
              </div>
              <div className="text-[10px] text-muted-foreground truncate">
                {user?.email}
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            title="Log Out"
            className="h-7 w-7 text-muted-foreground hover:text-rose-400 shrink-0"
          >
            <LogOut size={14} />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="dark min-h-screen w-full bg-background text-foreground flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col fixed inset-y-0 left-0 z-30 w-64">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-50 w-64 h-full animate-in slide-in-from-left duration-200">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:ml-64 min-h-screen">
        {/* Top Navbar */}
        <header className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 py-3 border-b border-border/70 bg-card/80 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden h-8 w-8 text-muted-foreground"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </Button>
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span>Admin Console</span>
              <span>/</span>
              <span className="text-foreground capitalize font-semibold">
                {activeTab === "rooms" ? "Rooms & Approvals" : activeTab}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {pendingCount > 0 && activeTab !== "rooms" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleTabChange("rooms")}
                className="h-7 text-xs bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20 gap-1.5"
              >
                <Clock size={12} className="animate-pulse" />
                <span>{pendingCount} Pending Approval</span>
              </Button>
            )}

            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[10px] border-primary/40 text-primary hidden sm:inline-flex">
                <Sparkles className="h-3 w-3 mr-1" /> Super Admin
              </Badge>
            </div>
          </div>
        </header>

        {/* Tab Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
