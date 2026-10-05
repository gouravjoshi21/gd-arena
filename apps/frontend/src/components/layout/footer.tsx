import { Link } from "react-router-dom";
import { Logo } from "@/components/shared/logo";

export function Footer() {
  return (
    <footer className="border-t border-border/40 py-8 bg-background/95 mt-auto">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-screen-2xl flex flex-col md:flex-row justify-between items-center gap-4">
        <Logo />
        <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-muted-foreground">
          <Link to="/login" className="hover:text-foreground transition-colors">
            Log in
          </Link>
          <Link to="/signup" className="hover:text-foreground transition-colors">
            Sign up
          </Link>
          <span>&copy; {new Date().getFullYear()} GD Arena. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
