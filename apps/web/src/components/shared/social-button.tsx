import React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SocialButtonProps extends React.ComponentProps<typeof Button> {
    provider: "google";
}

export function SocialButton({
    provider,
    className,
    children,
    ...props
}: SocialButtonProps) {
    return (
        <Button
            variant="outline"
            className={cn(
                "w-full h-11 dark:text-white bg-white text-zinc-900 border-none rounded-xl font-medium flex items-center justify-center gap-2.5 cursor-pointer text-sm shadow-sm",
                className
            )}
            {...props}
        >
            {provider === "google" && <GoogleIcon />}
            <span>{children}</span>
        </Button>
    );
}

function GoogleIcon() {
    return (
        <svg
            className="size-4 shrink-0"
            aria-hidden="true"
            focusable="false"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
        >
            <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
                fill="#4285F4"
                d="M46.5 24c0-1.63-.15-3.2-.43-4.75H24v9h12.75c-.55 2.87-2.17 5.3-4.61 6.93l7.15 5.54C43.43 36.56 46.5 30.93 46.5 24z"
            />
            <path
                fill="#FBBC05"
                d="M10.54 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.98-6.19z"
            />
            <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.15-5.54c-1.99 1.33-4.53 2.1-8.74 2.1-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
        </svg>
    );
}
