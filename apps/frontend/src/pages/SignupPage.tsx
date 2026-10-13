import { Link } from "react-router-dom";
import { Logo } from "@/components/shared/logo";
import { SignupForm } from "@/components/auth";
import { Gradient } from "@/components/shared/gradient";

export function SignupPage() {
  return (
    <div className="dark min-h-screen lg:h-screen lg:max-h-screen lg:overflow-hidden w-full bg-background text-foreground flex items-stretch select-none font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] w-full p-4 lg:p-5 gap-6 lg:max-h-full">
        {/* Left Side: Centered Unified Form Column */}
        <div className="flex flex-col justify-center max-w-[380px] mx-auto w-full py-5 lg:py-6 lg:h-full">
          <div className="flex flex-col gap-6.5 w-full">
            {/* Header & Logo linked to Home */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center">
                <Link to="/" aria-label="GD Arena home" className="outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg">
                  <Logo size={40} />
                </Link>
              </div>
              <div className="w-full h-px bg-border" />
            </div>

            {/* Title & Subtitle */}
            <div className="flex flex-col gap-1">
              <h1 className="text-3xl font-bold tracking-tight text-foreground m-0 text-left font-sans">
                Create an account
              </h1>
              <p className="text-sm text-muted-foreground text-left font-sans">
                Get started with GD Arena today.
              </p>
            </div>

            {/* Signup Form */}
            <SignupForm />

            {/* Footer */}
            <div className="flex flex-col gap-4.5">
              <div className="w-full h-px bg-border" />
              <div className="text-[0.75rem] text-muted-foreground text-left font-sans opacity-70">
                © {new Date().getFullYear()} GD Arena
              </div>
            </div>
          </div>
        </div>

        <Gradient />
      </div>
    </div>
  );
}
