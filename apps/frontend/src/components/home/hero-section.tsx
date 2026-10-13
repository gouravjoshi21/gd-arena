import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Sparkles,
  Activity,
  ShieldCheck,
  Play,
  Volume2,
  Maximize2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Gradient } from "@/components/shared/gradient";

export function HeroSection() {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <section className="relative w-full overflow-hidden pt-12 pb-24 md:pt-16 md:pb-32">
      {/* ---------------------------------------------------------------------- */}
      {/* 1. Ambient Background Gradient Shades Behind Entire Hero */}
      {/* ---------------------------------------------------------------------- */}
      <div className="pointer-events-none absolute inset-0 -z-20 overflow-hidden">
        {/* Top-left deep purple/indigo radial glow */}
        <div className="absolute -top-24 -left-20 h-[500px] w-[500px] rounded-full bg-indigo-600/20 blur-[130px]" />

        {/* Top-right violet/magenta radial shade */}
        <div className="absolute -top-32 -right-20 h-[520px] w-[520px] rounded-full bg-purple-600/15 blur-[140px]" />

        {/* Center ambient glow behind title */}
        <div className="absolute top-28 left-1/2 -translate-x-1/2 h-[350px] w-[650px] rounded-full bg-indigo-500/10 blur-[120px]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* -------------------------------------------------------------------- */}
        {/* 2. Center Hero Details (Title, Subtitle, CTA & Badges) */}
        {/* -------------------------------------------------------------------- */}
        <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
          {/* Eyebrow Badge */}
          <Badge
            variant="secondary"
            className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3.5 py-1 text-xs font-medium text-zinc-200 backdrop-blur-md shadow-sm"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-400 animate-pulse" />
            <span>Welcome to GD Arena · AI Evaluation</span>
          </Badge>

          {/* Main Headline */}
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl leading-[1.08]">
            Your all in One{" "}
            <span className="relative inline-block text-indigo-400 font-light select-none text-2xl sm:text-3xl lg:text-4xl -top-2 sm:-top-4">
              ✦
            </span>
            <br />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
              Group Discussion
            </span>{" "}
            Arena
          </h1>

          {/* Subtitle - More concise, slightly smaller and thicker (font-medium text-zinc-300) */}
          <p className="mt-4 max-w-2xl text-sm sm:text-base font-medium text-zinc-300 leading-relaxed">
            Practice real-time group discussions with peers, receive instant
            AI-powered speech evaluation, and sharpen your communication skills in an authentic arena.
          </p>

          {/* CTA & Social Proof Row */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {/* High-visibility Primary Action Button */}
            <Link to="/join-room">
              <Button
                size="lg"
                className="h-12 px-7 rounded-full font-semibold text-sm sm:text-base hover:shadow-white/20 transition-all hover:scale-[1.02] active:scale-[0.98] gap-2"
              >
                <span>Start Practicing</span>
                <ArrowRight className="size-4" />
              </Button>
            </Link>

            {/* Social Proof Avatar Stack */}
            <div className="flex items-center gap-3 pl-1">
              <div className="flex -space-x-2.5 overflow-hidden">
                <Avatar className="inline-block size-8 rounded-full ring-2 ring-background border border-white/20">
                  <AvatarImage
                    src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces&q=80"
                    alt="Discussant 1"
                  />
                  <AvatarFallback className="bg-indigo-600 text-[10px] text-white">
                    AJ
                  </AvatarFallback>
                </Avatar>
                <Avatar className="inline-block size-8 rounded-full ring-2 ring-background border border-white/20">
                  <AvatarImage
                    src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=faces&q=80"
                    alt="Discussant 2"
                  />
                  <AvatarFallback className="bg-purple-600 text-[10px] text-white">
                    MR
                  </AvatarFallback>
                </Avatar>
                <Avatar className="inline-block size-8 rounded-full ring-2 ring-background border border-white/20">
                  <AvatarImage
                    src="https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&h=100&fit=crop&crop=faces&q=80"
                    alt="Discussant 3"
                  />
                  <AvatarFallback className="bg-cyan-600 text-[10px] text-white">
                    SK
                  </AvatarFallback>
                </Avatar>
              </div>
              <div className="flex flex-col text-left">
                <span className="text-sm font-bold text-white tracking-tight leading-none">
                  1,000+
                </span>
                <span className="text-[11px] text-zinc-400 leading-tight">
                  Users
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* -------------------------------------------------------------------- */}
        {/* 3. Product Showcase & Video Section */}
        {/* -------------------------------------------------------------------- */}
        <div className="relative mx-auto mt-14 sm:mt-18 w-full max-w-5xl lg:max-w-6xl">
          {/* Feature Badges Row (Tightly coupled above the video container) */}
          <div className="mb-4 sm:mb-5 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-sm text-xs font-medium text-zinc-300 hover:border-white/25 hover:bg-white/[0.06] transition-colors">
              <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>WebRTC HD Audio</span>
            </div>
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-sm text-xs font-medium text-zinc-300 hover:border-white/25 hover:bg-white/[0.06] transition-colors">
              <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
              <span>AI Transcription</span>
            </div>
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-sm text-xs font-medium text-zinc-300 hover:border-white/25 hover:bg-white/[0.06] transition-colors">
              <Activity className="h-3.5 w-3.5 text-purple-400" />
              <span>Speech Analytics</span>
            </div>
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-sm text-xs font-medium text-zinc-300 hover:border-white/25 hover:bg-white/[0.06] transition-colors">
              <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
              <span>GD Evaluation</span>
            </div>
          </div>
          {/* Ambient Backlight Gradient Shades Behind the Container */}
          <div className="pointer-events-none absolute -inset-4 sm:-inset-10 -z-10 rounded-[3rem] bg-gradient-to-r from-blue-600/25 via-purple-600/35 to-cyan-500/25 blur-3xl opacity-75" />
          <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 -z-10 h-48 w-4/5 rounded-full bg-indigo-500/25 blur-[100px]" />
          <div className="pointer-events-none absolute -bottom-16 left-1/2 -translate-x-1/2 -z-10 h-40 w-3/4 rounded-full bg-purple-600/25 blur-[100px]" />

          {/* Main Showcase Card / Video Player Wrapper */}
          <div className="group relative w-full overflow-hidden rounded-2xl sm:rounded-3xl lg:rounded-[2.5rem] border border-white/15 bg-zinc-950/80 shadow-2xl shadow-indigo-950/50 ring-1 ring-white/10">
            {/* Top Video Player Window Bar */}
            <div className="flex items-center justify-between border-b border-white/10 bg-black/40 px-4 py-3 backdrop-blur-md">
              {/* Window dots */}
              <div className="flex items-center gap-2">
                <span className="size-3 rounded-full bg-[#ff5f57]/80 inline-block border border-[#e0443e]/50" />
                <span className="size-3 rounded-full bg-[#febc2e]/80 inline-block border border-[#d89e24]/50" />
                <span className="size-3 rounded-full bg-[#28c840]/80 inline-block border border-[#1aab29]/50" />
              </div>

              {/* Title / Status Pill */}
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-medium text-zinc-300">
                <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>GD Arena · Live Discussion Demo</span>
              </div>

              {/* Resolution / FPS badge */}
              <div className="text-[11px] font-mono text-zinc-400 hidden sm:block">
                1080p · 60fps
              </div>
            </div>

            {/* Inner Video / Image Viewport */}
            <div className="relative aspect-[16/10] sm:aspect-[16/9] min-h-[360px] sm:min-h-[480px] lg:min-h-[560px] w-full overflow-hidden flex items-center justify-center">
              {/* Product Visual from Login Page */}
              <Gradient className="w-full h-full rounded-none" />

              {/* Frosted vignette overlay */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

              {/* Simulated Live Product Overlay: Speaker Card (Top Left) */}
              <div className="hidden sm:flex absolute top-6 left-6 z-10 items-center gap-3 rounded-2xl border border-white/15 bg-black/50 px-4 py-2.5 backdrop-blur-md shadow-xl text-left select-none">
                <div className="relative">
                  <Avatar className="size-9 ring-2 ring-emerald-400/80">
                    <AvatarImage
                      src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces&q=80"
                      alt="Speaker"
                    />
                    <AvatarFallback className="bg-indigo-600 text-white text-xs">
                      SP
                    </AvatarFallback>
                  </Avatar>
                  <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-emerald-400 ring-2 ring-black" />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-white">
                      Participant #2
                    </span>
                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.2 text-[9px] font-bold text-emerald-300">
                      Speaking
                    </span>
                  </div>
                  {/* Simulated audio visualizer equalizer bars */}
                  <div className="mt-1 flex items-center gap-0.5">
                    <span className="h-2 w-0.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="h-3.5 w-0.5 rounded-full bg-emerald-400 animate-pulse [animation-delay:150ms]" />
                    <span className="h-1.5 w-0.5 rounded-full bg-emerald-400 animate-pulse [animation-delay:300ms]" />
                    <span className="h-4 w-0.5 rounded-full bg-emerald-400 animate-pulse [animation-delay:75ms]" />
                    <span className="h-2 w-0.5 rounded-full bg-emerald-400 animate-pulse [animation-delay:200ms]" />
                  </div>
                </div>
              </div>

              {/* Simulated Live Product Overlay: AI Evaluation Chip (Bottom Right) */}
              <div className="hidden md:flex absolute bottom-16 right-6 z-10 flex-col gap-1 rounded-2xl border border-white/15 bg-black/50 p-3.5 backdrop-blur-md shadow-xl text-left select-none max-w-xs">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    <Sparkles className="size-3.5 text-indigo-400" />
                    <span>AI Evaluation</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-400 font-mono">
                    9.4 / 10
                  </span>
                </div>
                <p className="text-[11px] text-zinc-300 leading-snug mt-0.5">
                  &ldquo;Clear articulation, strong counter-argument, high fluency.&rdquo;
                </p>
              </div>

              {/* Center Play Button HUD */}
              <div className="relative z-10 flex flex-col items-center gap-4">
                <button
                  type="button"
                  onClick={() => setIsPlaying(!isPlaying)}
                  aria-label={isPlaying ? "Pause Video Demo" : "Play Video Demo"}
                  className="group/btn relative flex size-16 sm:size-20 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white backdrop-blur-md shadow-2xl transition-all duration-300 hover:scale-110 hover:bg-white/25 active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500"
                >
                  {/* Subtle pulsing radar ring */}
                  <span className="absolute -inset-2 rounded-full border border-white/20 animate-ping opacity-40 pointer-events-none" />

                  <Play className="size-7 sm:size-8 fill-white text-white ml-1 transition-transform group-hover/btn:scale-105" />
                </button>
                <div className="rounded-full border border-white/15 bg-black/40 px-4 py-1.5 backdrop-blur-md shadow-md text-xs sm:text-sm font-medium text-white/90">
                  {isPlaying ? "Product Demo Playing" : "Watch Product Walkthrough · 01:45"}
                </div>
              </div>

              {/* Bottom Video Player HUD Controls Bar */}
              <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-2 border-t border-white/10 bg-black/50 p-3 sm:px-6 backdrop-blur-md">
                {/* Progress bar */}
                <div className="group/progress relative h-1.5 w-full cursor-pointer rounded-full bg-white/20">
                  <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500" />
                  <div className="absolute top-1/2 left-[40%] -translate-y-1/2 size-3 rounded-full bg-white shadow-md ring-2 ring-indigo-500" />
                </div>

                <div className="flex items-center justify-between text-xs text-zinc-300">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsPlaying(!isPlaying)}
                      className="hover:text-white transition-colors"
                      aria-label="Toggle play"
                    >
                      <Play className="size-4 fill-current" />
                    </button>
                    <Volume2 className="size-4 hover:text-white transition-colors cursor-pointer" />
                    <span className="font-mono text-[11px] text-zinc-400">
                      00:42 / 01:45
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-200">
                      HD
                    </span>
                    <Maximize2 className="size-4 hover:text-white transition-colors cursor-pointer" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
