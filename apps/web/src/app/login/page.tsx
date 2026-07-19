import { Logo } from "@/components/shared/logo";
import { LoginForm } from "@/components/auth";
import { Gradient } from "@/components/shared/gradient";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login - GD Arena",
  description: "Login to your GD Arena account.",
};

export default function LoginPage() {
  return (
    // Wrap entire layout in .dark to ensure dark theme parameters apply correctly
    <div className="dark min-h-screen lg:h-screen lg:max-h-screen lg:overflow-hidden w-full bg-background text-foreground flex items-stretch select-none font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] w-full p-4 lg:p-5 gap-6 lg:max-h-full">
        {/* Left Side: Centered Unified Form Column */}
        <div className="flex flex-col justify-center max-w-[380px] mx-auto w-full py-5 lg:py-6 lg:h-full">
          <div className="flex flex-col gap-6.5 w-full">
            {/* Header & Logo */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center">
                <Logo size={40} />
              </div>
              <div className="w-full h-px bg-border" />
            </div>

            {/* Title & Subtitle */}
            <div className="flex flex-col gap-1">
              <p className="text-3xl font-bold tracking-tight text-foreground m-0 text-left font-sans">
                Login
              </p>
              <p className="text-sm text-muted-foreground text-left font-sans">
                Enter your details below to login
              </p>
            </div>

            {/* Login Form */}
            <LoginForm />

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
