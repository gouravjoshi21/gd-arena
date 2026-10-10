import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/logo";

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 max-w-screen-2xl items-center justify-between px-4 sm:px-6 lg:px-8 mx-auto">
        <Link to="/" className="flex items-center gap-2">
          <Logo />
        </Link>
        <nav className="flex items-center gap-3">
          <Link to="/room/gd-101">
            <Button
              variant="outline"
              className="h-10 rounded-xl text-xs sm:text-sm font-medium px-3.5 border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 gap-1.5"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Arena
            </Button>
          </Link>
          <Link to="/login">
            <Button
              variant="ghost"
              className="h-10.5 rounded-xl text-sm font-medium px-4"
            >
              Log in
            </Button>
          </Link>
          <Link to="/signup">
            <Button className="h-10.5 rounded-xl text-sm font-medium px-6 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm">
              Sign up
            </Button>
          </Link>
        </nav>
      </div>
    </header>
  );
}
