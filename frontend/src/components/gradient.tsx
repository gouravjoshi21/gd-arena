export function Gradient() {
    return (
        <>
            {/* Right Side: High-fidelity premium mesh gradient graphics */}
            <div className="hidden lg:block relative rounded-[2rem] overflow-hidden w-full h-full">
                {/* Base deep blue/indigo background */}
                <div className="absolute inset-0 bg-gradient-to-br from-[#1d4ed8] to-[#1e1b4b]" />

                {/* Cyan/Aqua highlight blob on the top/right */}
                <div className="absolute -top-[10%] -right-[10%] w-[70%] h-[70%] bg-[#06b6d4] rounded-full filter blur-[110px] opacity-70 mix-blend-screen" />

                {/* Neon Blue gradient blob on top left */}
                <div className="absolute -top-[5%] -left-[10%] w-[65%] h-[65%] bg-[#3b82f6] rounded-full filter blur-[100px] opacity-75 mix-blend-screen" />

                {/* Purple/Pink core gradient blob in the center */}
                <div className="absolute top-[25%] -left-[20%] w-[85%] h-[85%] bg-[#d946ef] rounded-full filter blur-[130px] opacity-60 mix-blend-screen animate-pulse duration-[8000ms]" />

                {/* Peach/Orange gradient blob on the bottom right */}
                <div className="absolute -bottom-[15%] -right-[15%] w-[85%] h-[85%] bg-[#f97316] rounded-full filter blur-[120px] opacity-80 mix-blend-screen" />

                {/* Subtle overlay texture to give it a modern frosted feel */}
                <div className="absolute inset-0 bg-white/[0.02] backdrop-blur-[1px] pointer-events-none" />
            </div>
        </>
    )
}