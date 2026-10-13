import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/logo";

export function MainNav() {
  const location = useLocation();

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Join Room", href: "/join-room" },
    { label: "Create Room", href: "/create-room" },
    { label: "Live Arena", href: "/arena" },
  ];

  const isActive = (href: string) => {
    if (href === "/") return location.pathname === "/";
    return location.pathname.startsWith(href);
  };

  return (
    <div className="mr-4 hidden md:flex items-center">
      <Link
        to="/"
        className="mr-4 flex items-center gap-2 lg:mr-6 transition-opacity hover:opacity-90"
      >
        <Logo size={24} />
      </Link>
      <nav className="flex items-center gap-4 text-sm xl:gap-6 font-medium">
        {navLinks.map((link) => (
          <Link
            key={link.href}
            to={link.href}
            className={cn(
              "transition-colors hover:text-foreground/80",
              isActive(link.href)
                ? "text-foreground font-semibold"
                : "text-foreground/60"
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
