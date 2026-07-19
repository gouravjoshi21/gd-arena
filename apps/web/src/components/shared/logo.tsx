import React from "react";
import Image from "next/image";
import logo from "@/assets/Icon.svg";

interface LogoProps {
    size?: number;
    className?: string;
}

export function Logo({ size = 32, className }: LogoProps) {
    const textSizeClass =
        size <= 24 ? "text-lg" : size <= 32 ? "text-xl" : "text-2xl";

    return (
        <div className={`flex items-center gap-2.5 select-none ${className ?? ""}`}>
            <Image
                src={logo}
                alt="GD Arena logo"
                width={size}
                height={size}
                style={{ width: size, height: size }}
                priority
            />
            <span
                className={`font-heading font-semibold tracking-wide text-white ${textSizeClass}`}
            >
                GD Arena
            </span>
        </div>
    );
}
