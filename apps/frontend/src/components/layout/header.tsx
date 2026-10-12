import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/logo";

export function Header() {
  return (
    <header className="w-full border-b border-[#3f3f46] bg-transparent text-white">
      <div className="mx-auto grid h-16 w-full grid-cols-[1fr_auto_1fr] items-center px-14 max-lg:flex max-lg:justify-between max-lg:gap-8 max-sm:gap-2 max-sm:px-5">
        <Link to="/" aria-label="GD Arena home" className="justify-self-start">
          <Logo />
        </Link>
        <nav
          aria-label="Main navigation"
          className="flex items-center gap-8 whitespace-nowrap text-base font-medium text-[#a1a1aa] max-lg:hidden"
        >
          <span>Features</span>
          <span>Pricing</span>
          <span>Blog</span>
          <span>Company</span>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Link
            to="/login"
            className="flex h-10 w-[72px] items-center justify-center rounded-lg px-3 text-sm font-medium text-[#fafafa] hover:text-white/80 max-sm:h-9 max-sm:w-auto max-sm:px-1"
          >
            Sign In
          </Link>
          <Link to="/signup">
            <Button className="h-10 w-[122px] rounded-[10px] bg-[#1c76ec] px-3 text-sm font-medium text-[#fafafa] hover:bg-[#176bd8] max-sm:h-9 max-sm:w-auto max-sm:px-2">
              Get Started
            </Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
