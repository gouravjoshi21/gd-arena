import { useState } from "react";
import { Activity, CheckSquare, Menu, X, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface AdminLayoutProps {
  children: React.ReactNode;
  activeTab: "active" | "completed";
  onTabChange: (tab: "active" | "completed") => void;
}

interface NavItem {
  label: string;
  tab: "active" | "completed";
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { label: "Active GDs", tab: "active", icon: <Activity size={18} /> },
  { label: "Completed GDs", tab: "completed", icon: <CheckSquare size={18} /> },
];

export function AdminLayout({ children, activeTab, onTabChange }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleTabChange = (tab: "active" | "completed") => {
    onTabChange(tab);
    setSidebarOpen(false);
  };

  const Sidebar = () => (
    <div className="flex flex-col h-full bg-card border-r border-border w-64">
      {/* Logo / brand */}
      <div className="flex items-center gap-2 px-4 py-5 border-b border-border">
        <ShieldCheck size={22} className="text-primary shrink-0" />
        <span className="font-bold text-lg tracking-tight">GD Arena</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.tab}
            onClick={() => handleTabChange(item.tab)}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors text-left",
              activeTab === item.tab
                ? "bg-accent text-accent-foreground font-medium"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      {/* Admin badge */}
      <div className="px-4 py-4 border-t border-border">
        <div className="flex items-center gap-2">
          <div className="size-2 rounded-full bg-primary" />
          <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
            Admin Panel
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="dark min-h-screen w-full bg-background text-foreground flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col fixed inset-y-0 left-0 z-20 w-64">
        <Sidebar />
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-50 w-64 h-full">
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col md:ml-64 min-h-screen">
        {/* Mobile top bar */}
        <div className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </Button>
          <span className="font-semibold">GD Arena Admin</span>
        </div>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
