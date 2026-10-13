import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Home,
  Video,
  Radio,
  LayoutDashboard,
  ShieldAlert,
  LogIn,
  UserPlus,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth-context";

interface CommandItem {
  id: string;
  title: string;
  category: "Navigation" | "Actions";
  icon: React.ComponentType<{ className?: string }>;
  perform: () => void;
  keywords?: string[];
}

export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const items: CommandItem[] = useMemo(() => {
    const navItems: CommandItem[] = [
      {
        id: "home",
        title: "Home",
        category: "Navigation",
        icon: Home,
        perform: () => {
          navigate("/");
          setOpen(false);
        },
        keywords: ["home", "landing", "main"],
      },
      {
        id: "join-room",
        title: "Join Room",
        category: "Navigation",
        icon: Video,
        perform: () => {
          navigate("/join-room");
          setOpen(false);
        },
        keywords: ["join", "meeting", "call", "discussion"],
      },
      {
        id: "create-room",
        title: "Create Room",
        category: "Navigation",
        icon: Plus,
        perform: () => {
          navigate("/create-room");
          setOpen(false);
        },
        keywords: ["create", "new", "room", "host", "start"],
      },
      {
        id: "arena",
        title: "Live Arena",
        category: "Navigation",
        icon: Radio,
        perform: () => {
          navigate("/arena");
          setOpen(false);
        },
        keywords: ["live", "arena", "stream", "practice", "video"],
      },
    ];

    if (isAuthenticated) {
      navItems.push(
        {
          id: "dashboard",
          title: "User Dashboard",
          category: "Navigation",
          icon: LayoutDashboard,
          perform: () => {
            navigate("/dashboard");
            setOpen(false);
          },
          keywords: ["dashboard", "profile", "account", "stats"],
        },
        {
          id: "admin",
          title: "Admin Panel",
          category: "Navigation",
          icon: ShieldAlert,
          perform: () => {
            navigate("/admin");
            setOpen(false);
          },
          keywords: ["admin", "settings", "manage"],
        }
      );
    }

    const actionItems: CommandItem[] = [];
    if (!isAuthenticated) {
      actionItems.push(
        {
          id: "login",
          title: "Sign In",
          category: "Actions",
          icon: LogIn,
          perform: () => {
            navigate("/login");
            setOpen(false);
          },
          keywords: ["login", "signin", "auth"],
        },
        {
          id: "signup",
          title: "Create Account",
          category: "Actions",
          icon: UserPlus,
          perform: () => {
            navigate("/signup");
            setOpen(false);
          },
          keywords: ["signup", "register", "create"],
        }
      );
    }

    return [...navItems, ...actionItems];
  }, [isAuthenticated, navigate]);

  const filteredItems = useMemo(() => {
    if (!query.trim()) return items;
    const lower = query.toLowerCase().trim();
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(lower) ||
        item.keywords?.some((kw) => kw.toLowerCase().includes(lower))
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (filteredItems.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      filteredItems[selectedIndex]?.perform();
    }
  };

  return (
    <>
      <Button
        variant="outline"
        onClick={() => {
          setQuery("");
          setOpen(true);
        }}
        className="relative h-8 w-36 sm:w-44 md:w-48 lg:w-64 justify-start rounded-[0.5rem] bg-muted/50 text-xs sm:text-sm font-normal text-muted-foreground shadow-none sm:pr-12 hover:bg-muted/80 hover:text-foreground border-border/60"
        aria-label="Open search dialog"
      >
        <Search className="mr-2 size-3.5 shrink-0 opacity-70" />
        <span className="hidden lg:inline-flex">Search GD Arena...</span>
        <span className="inline-flex lg:hidden">Search...</span>
        <kbd className="pointer-events-none absolute right-[0.3rem] top-[0.35rem] hidden h-5 select-none items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
          <span className="text-[11px]">⌘</span>K
        </kbd>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="p-0 overflow-hidden sm:max-w-lg border-border/80 shadow-2xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Search Command Menu</DialogTitle>
          </DialogHeader>

          <div
            className="flex flex-col"
            onKeyDown={handleKeyDown}
          >
            {/* Search Input bar */}
            <div className="flex items-center border-b border-border/60 px-3.5 h-12">
              <Search className="size-4 shrink-0 text-muted-foreground mr-2.5 opacity-70" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or search..."
                className="flex-1 bg-transparent text-sm placeholder:text-muted-foreground text-foreground outline-none"
                autoFocus
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="text-xs text-muted-foreground hover:text-foreground px-1"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Results list */}
            <div className="max-h-72 overflow-y-auto p-2 space-y-1">
              {filteredItems.length === 0 ? (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  No results found for &ldquo;{query}&rdquo;
                </div>
              ) : (
                filteredItems.map((item, index) => {
                  const Icon = item.icon;
                  const isSelected = index === selectedIndex;
                  return (
                    <div
                      key={item.id}
                      onClick={() => item.perform()}
                      onMouseEnter={() => setSelectedIndex(index)}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm cursor-pointer select-none transition-colors ${
                        isSelected
                          ? "bg-accent text-accent-foreground font-medium"
                          : "text-foreground hover:bg-accent/60"
                      }`}
                    >
                      <Icon className="size-4 text-muted-foreground shrink-0" />
                      <span className="flex-1 truncate">{item.title}</span>
                      <span className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider">
                        {item.category}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer with keyboard hints */}
            <div className="flex items-center justify-between border-t border-border/60 px-3.5 py-2 text-[11px] text-muted-foreground bg-muted/30">
              <div className="flex items-center gap-2">
                <span>Navigate</span>
                <kbd className="rounded border border-border bg-background px-1 font-mono text-[10px]">↑</kbd>
                <kbd className="rounded border border-border bg-background px-1 font-mono text-[10px]">↓</kbd>
              </div>
              <div className="flex items-center gap-2">
                <span>Select</span>
                <kbd className="rounded border border-border bg-background px-1 font-mono text-[10px]">↵</kbd>
                <span>Close</span>
                <kbd className="rounded border border-border bg-background px-1 font-mono text-[10px]">esc</kbd>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
