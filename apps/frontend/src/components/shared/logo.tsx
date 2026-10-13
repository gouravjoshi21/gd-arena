import type { CSSProperties } from "react";
import logo from "@/assets/logo.svg";

interface LogoProps {
  size?: number;
  mobileSize?: number;
  className?: string;
}

export function Logo({ size = 32, mobileSize = size, className }: LogoProps) {
  const textSizeClass =
    size <= 24 ? "text-lg" : size <= 32 ? "text-xl" : "text-2xl";
  const imageStyle: CSSProperties & Record<`--${string}`, string> = {
    "--logo-size": `${size}px`,
    "--mobile-logo-size": `${mobileSize}px`,
  };

  return (
    <div className={`flex items-center gap-2.5 select-none ${className ?? ""}`}>
      <img
        src={logo}
        alt="GD Arena logo"
        width={size}
        height={size}
        style={imageStyle}
        className="size-[var(--logo-size)] max-sm:size-[var(--mobile-logo-size)] rounded-md shrink-0 object-contain"
      />
      <span
        className={`whitespace-nowrap font-heading font-bold tracking-tight text-foreground ${textSizeClass}`}
      >
        GD Arena
      </span>
    </div>
  );
}
