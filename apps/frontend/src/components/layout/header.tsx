import { Link, useNavigate } from "react-router-dom";
import {
  LogOut,
  LayoutDashboard,
  Video,
  User as UserIcon,
  Plus,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { MainNav } from "./main-nav";
import { MobileNav } from "./mobile-nav";
import { CommandMenu } from "./command-menu";

export function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const userDisplayName = user?.name || user?.email?.split("@")[0] || "User";
  const userInitials = (userDisplayName || "U").slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        {/* Desktop Main Nav with Logo and Links */}
        <MainNav />

        {/* Mobile Nav with Sheet Drawer */}
        <MobileNav />

        {/* Mobile Brand for small screens */}
        <div className="flex items-center md:hidden mr-2">
          <Link to="/" className="flex items-center gap-2">
            <Logo size={22} />
          </Link>
        </div>

        {/* Right Action Section: Command Search, Socials, Theme, Auth */}
        <div className="flex flex-1 items-center justify-end gap-2">
          {/* Command Menu Search Bar (⌘K trigger) */}
          <div className="w-auto flex-none">
            <CommandMenu />
          </div>

          <nav className="flex items-center gap-1">
            {/* GitHub Link */}
            <Button variant="ghost" size="icon" className="size-8 hidden sm:inline-flex" asChild>
              <a
                href="https://github.com/gouravjoshi21/gd-arena"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub repository"
              >
                <svg
                  className="size-4 fill-current"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
              </a>
            </Button>

            <Separator orientation="vertical" className="h-4 mx-1 hidden sm:block" />

            {/* User Auth controls */}
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="relative size-8 rounded-full p-0 select-none hover:opacity-80"
                    aria-label="User profile menu"
                  >
                    <Avatar className="size-8 border border-border">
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
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-60" align="end" sideOffset={8}>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex items-center gap-2.5 px-0.5 py-1">
                      <Avatar className="size-9 rounded-full border border-border shrink-0">
                        {user?.avatarUrl && (
                          <AvatarImage
                            src={user.avatarUrl}
                            alt={userDisplayName}
                            referrerPolicy="no-referrer"
                            className="object-cover rounded-full"
                          />
                        )}
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                          {userInitials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col min-w-0">
                        <p className="text-sm font-semibold leading-none truncate">{userDisplayName}</p>
                        <p className="text-xs text-muted-foreground truncate mt-1">
                          {user?.email}
                        </p>
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    {user?.role === "ADMIN" && (
                      <DropdownMenuItem asChild>
                        <Link to="/dashboard" className="cursor-pointer">
                          <LayoutDashboard className="mr-2 size-4" />
                          <span>Admin Dashboard</span>
                          <DropdownMenuShortcut>⌘D</DropdownMenuShortcut>
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild>
                      <Link to="/profile" className="cursor-pointer">
                        <UserIcon className="mr-2 size-4" />
                        <span>Profile</span>
                        <DropdownMenuShortcut>⌘P</DropdownMenuShortcut>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/join-room" className="cursor-pointer">
                        <Video className="mr-2 size-4" />
                        <span>Join Room</span>
                        <DropdownMenuShortcut>⌘J</DropdownMenuShortcut>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/create-room" className="cursor-pointer">
                        <Plus className="mr-2 size-4" />
                        <span>Create Room</span>
                        <DropdownMenuShortcut>⌘C</DropdownMenuShortcut>
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    variant="destructive"
                    className="cursor-pointer"
                  >
                    <LogOut className="mr-2 size-4" />
                    <span>Log out</span>
                    <DropdownMenuShortcut>⇧⌘Q</DropdownMenuShortcut>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden md:flex items-center gap-1.5 ml-1">
                <Button asChild variant="ghost" size="sm" className="h-8 px-2.5 text-xs sm:text-sm">
                  <Link to="/login">Sign In</Link>
                </Button>
                <Button asChild size="sm" className="h-8 px-3 text-xs sm:text-sm shadow-xs">
                  <Link to="/signup">Get Started</Link>
                </Button>
              </div>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
