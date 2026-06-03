import React from "react"
import logo from "../assets/Icon.svg"

interface LogoProps extends React.SVGProps<SVGSVGElement> {
  size?: number
}

export function Logo({ size = 28, className, ...props }: LogoProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      {/* <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        {...props}
      >
        <circle cx="8" cy="8" r="4.5" fill="currentColor" />
        <circle cx="16" cy="8" r="3.5" fill="currentColor" className="opacity-90" />
        <circle cx="8" cy="16" r="3.5" fill="currentColor" className="opacity-90" />
        <circle cx="15.5" cy="15.5" r="4" fill="currentColor" className="opacity-80" />
        <line x1="8" y1="8" x2="16" y2="8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="opacity-40" />
        <line x1="8" y1="8" x2="8" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="opacity-40" />
        <line x1="16" y1="8" x2="15.5" y2="15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="opacity-40" />
        <line x1="8" y1="16" x2="15.5" y2="15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="opacity-40" />
      </svg> */}

      <img src={logo} alt="Logo" className="w-12 h-12" />

      <span className="font-heading text-3xl font-semibold tracking-wide text-white">
        GD Arena
      </span>
    </div>
  )
}
