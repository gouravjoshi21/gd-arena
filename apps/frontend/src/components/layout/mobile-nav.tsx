import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, LogOut, LayoutDashboard, Video, User as UserIcon, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/logo";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate("/login");
  };

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Join Room", href: "/join-room" },
    { label: "Create Room", href: "/create-room" },
  ];

  const isActive = (href: string) => {
    if (href === "/") return location.pathname === "/";
    return location.pathname.startsWith(href);
  };

  const userDisplayName = user?.name || user?.email?.split("@")[0] || "User";
  const userInitials = (userDisplayName || "U").slice(0, 2).toUpperCase();

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          className="mr-2 px-0 text-base hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 md:hidden"
          aria-label="Toggle navigation menu"
        >
          <Menu className="size-5" />
          <span className="sr-only">Toggle Menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="pr-0 sm:max-w-xs flex flex-col justify-between">
        <div className="flex flex-col space-y-4">
          <SheetHeader className="text-left px-4 pt-2 pb-0">
            <SheetTitle asChild>
              <Link
                to="/"
                className="flex items-center gap-2"
                onClick={() => setOpen(false)}
              >
                <Logo size={24} />
              </Link>
            </SheetTitle>
          </SheetHeader>

          <div className="px-4">
            <Separator className="my-1" />
          </div>

          <div className="flex flex-col space-y-3 px-4">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "text-sm font-medium transition-colors hover:text-foreground",
                  isActive(link.href)
                    ? "text-foreground font-semibold"
                    : "text-muted-foreground"
                )}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Bottom Auth Section */}
        <div className="flex flex-col space-y-3 p-4 pr-6 border-t border-border/60">
          {isAuthenticated ? (
            <div className="flex flex-col space-y-3">
              <div className="flex items-center gap-3">
                <Avatar className="size-9 border border-border">
                  {user?.avatarUrl && (
                    <AvatarImage
                      src={user.avatarUrl}
                      alt={userDisplayName}
                      className="object-cover"
                    />
                  )}
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col truncate">
                  <span className="text-sm font-medium text-foreground truncate">
                    {userDisplayName}
                  </span>
                  <span className="text-xs text-muted-foreground truncate">
                    {user?.email}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-1 pt-1">
                {user?.role === "ADMIN" && (
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="justify-start gap-2 h-8"
                    onClick={() => setOpen(false)}
                  >
                    <Link to="/dashboard">
                      <LayoutDashboard className="size-3.5" />
                      <span>Admin Dashboard</span>
                    </Link>
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="justify-start gap-2 h-8"
                  onClick={() => setOpen(false)}
                >
                  <Link to="/profile">
                    <UserIcon className="size-3.5" />
                    <span>My Profile</span>
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="justify-start gap-2 h-8"
                  onClick={() => setOpen(false)}
                >
                  <Link to="/join-room">
                    <Video className="size-3.5" />
                    <span>Join Room</span>
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="justify-start gap-2 h-8"
                  onClick={() => setOpen(false)}
                >
                  <Link to="/create-room">
                    <Plus className="size-3.5" />
                    <span>Create Room</span>
                  </Link>
                </Button>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleLogout}
                className="w-full justify-center gap-2 mt-2 h-8"
              >
                <LogOut className="size-3.5" />
                <span>Log out</span>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col space-y-2.5">
              <p className="text-xs text-muted-foreground px-0.5">
                Join discussion rooms and track your GD progress.
              </p>
              <Button
                type="button"
                size="sm"
                className="w-full h-9 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-medium shadow-sm cursor-pointer"
                onClick={() => {
                  setOpen(false);
                  navigate("/signup");
                }}
              >
                Get Started
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full h-9 border-white/10 cursor-pointer"
                onClick={() => {
                  setOpen(false);
                  navigate("/login");
                }}
              >
                Sign In
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
