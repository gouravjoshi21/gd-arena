import React from "react";
import { cn } from "@/lib/utils";

interface GradientProps {
  className?: string;
  children?: React.ReactNode;
}

export function Gradient({ className, children }: GradientProps) {
  return (
    <div
      className={cn(
        "relative rounded-[2rem] overflow-hidden w-full h-full",
        className === undefined ? "hidden lg:block" : className
      )}
    >
      {/* Base background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#1d4ed8] to-[#1e1b4b]" />

      {/* Cyan highlight blob */}
      <div className="absolute -top-[10%] -right-[10%] w-[70%] h-[70%] bg-[#06b6d4] rounded-full filter blur-[110px] opacity-70 mix-blend-screen" />

      {/* Neon blue blob */}
      <div className="absolute -top-[5%] -left-[10%] w-[65%] h-[65%] bg-[#3b82f6] rounded-full filter blur-[100px] opacity-75 mix-blend-screen" />

      {/* Purple/Pink center blob */}
      <div className="absolute top-[25%] -left-[20%] w-[85%] h-[85%] bg-[#d946ef] rounded-full filter blur-[130px] opacity-60 mix-blend-screen animate-pulse duration-[8000ms]" />

      {/* Orange bottom-right blob */}
      <div className="absolute -bottom-[15%] -right-[15%] w-[85%] h-[85%] bg-[#f97316] rounded-full filter blur-[120px] opacity-80 mix-blend-screen" />

      {/* Frosted overlay */}
      <div className="absolute inset-0 bg-white/[0.02] backdrop-blur-[1px] pointer-events-none" />

      {children}
    </div>
  );
}

