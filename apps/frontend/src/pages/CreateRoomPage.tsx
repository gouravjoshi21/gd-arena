import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Lightbulb,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { roomApi } from "@/lib/api";

const TOPIC_SUGGESTIONS = [
  {
    label: "AI & Job Displacement",
    topic: "Will artificial intelligence create more jobs than it destroys in the next 5 years?",
    description: "Focus on workforce evolution, reskilling imperatives, and historical parallels to the Industrial Revolution.",
  },
  {
    label: "Remote vs In-Office",
    topic: "Is remote work better for innovation and company culture than physical offices?",
    description: "Discuss collaboration hurdles, deep focus productivity, and the future of asynchronous work cultures.",
  },
  {
    label: "Higher Education Reform",
    topic: "Are traditional university degrees becoming obsolete in the tech economy?",
    description: "Examine portfolio-based hiring, apprenticeships, and the skyrocketing cost of conventional degrees.",
  },
  {
    label: "Carbon Taxes",
    topic: "Should carbon taxes be universally mandatory for multinational corporations?",
    description: "Debate economic impacts, international compliance challenges, and incentives for green tech innovation.",
  },
  {
    label: "Social Media & Free Speech",
    topic: "Should algorithms optimizing for user engagement be legally regulated?",
    description: "Explore mental health implications, civic discourse, and the line between curation and censorship.",
  },
];

const DURATION_OPTIONS = [
  { minutes: 1, label: "10 sec", sub: "Quick Test", isPopular: true },
  { minutes: 10, label: "10 min", sub: "Quick Pitch" },
  { minutes: 15, label: "15 min", sub: "Speed Debate" },
  { minutes: 30, label: "30 min", sub: "Standard GD" },
  { minutes: 45, label: "45 min", sub: "In-Depth" },
  { minutes: 60, label: "60 min", sub: "Comprehensive" },
];

const LEVEL_OPTIONS = [
  { id: "Beginner", label: "Beginner", desc: "Friendly pacing & foundational feedback" },
  { id: "Intermediate", label: "Intermediate", desc: "Structured turns & balanced debate" },
  { id: "Advanced", label: "Competitive", desc: "Strict timers & aggressive AI scoring" },
];

export function CreateRoomPage() {
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const [roomName, setRoomName] = useState("");
  const [topic, setTopic] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(1);
  const [level, setLevel] = useState("Intermediate");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const hostDisplayName = user?.name || "You";

  const handleApplyPreset = (preset: (typeof TOPIC_SUGGESTIONS)[number]) => {
    setTopic(preset.topic);
    if (!roomName.trim()) {
      setRoomName(preset.label);
    }
    if (!description.trim()) {
      setDescription(preset.description);
    }
    setErrorMessage("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = roomName.trim();
    const trimmedTopic = topic.trim();
    const trimmedDesc = description.trim();

    if (!trimmedName) {
      setErrorMessage("Please enter a room name.");
      return;
    }
    if (!trimmedTopic) {
      setErrorMessage("Please enter a discussion topic.");
      return;
    }

    const accessToken = token || localStorage.getItem("accessToken");
    if (!accessToken) {
      setErrorMessage("You must be signed in to create a room. Please sign in to continue.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const result = await roomApi.create(
        {
          name: trimmedName,
          topic: trimmedTopic,
          description: trimmedDesc || undefined,
          duration: Math.max(1, Math.round(durationMinutes)),
        },
        accessToken
      );

      if (!result.success || !result.data?.room) {
        if (
          result.message?.toLowerCase().includes("token") ||
          result.message?.toLowerCase().includes("unauthorized")
        ) {
          setErrorMessage("Your session has expired. Please sign in again.");
        } else {
          setErrorMessage(result.message || "Failed to create room. Please try again.");
        }
        return;
      }

      const createdRoom = result.data.room;

      // Direct host straight to PreJoin device check page with complete room state
      navigate(`/pre-join/${encodeURIComponent(createdRoom.code)}`, {
        state: {
          roomName: createdRoom.name,
          topic: createdRoom.topic,
          description: createdRoom.description,
          durationMinutes: createdRoom.duration,
          participantStatus: "ACTIVE",
          hostName: createdRoom.host?.name || hostDisplayName,
          level,
          isHost: true,
        },
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "An unexpected error occurred while creating the room."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0b0a0e] bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat text-[#fafafa] selection:bg-indigo-500/30 selection:text-white">
      <Header />

      <main className="flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="mx-auto max-w-6xl">
          {/* Top breadcrumb & eyebrow */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/join-room"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to Join Room</span>
            </Link>

            <Badge
              variant="secondary"
              className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300 backdrop-blur-md"
            >
              <Sparkles className="size-3.5 text-violet-400" />
              <span>Host Arena Mode</span>
            </Badge>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
              Create a New Discussion Room
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-zinc-400 max-w-2xl leading-relaxed">
              Define your topic, set duration guidelines, and start an arena session. You will be able
              to verify audio & video on the next screen before inviting participants.
            </p>
          </div>

          {/* Main 2-column grid */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            {/* Left Column: Form */}
            <div className="lg:col-span-7">
              <form onSubmit={handleSubmit} className="space-y-6">
                <Card className="border-white/10 bg-[#14131a]/90 backdrop-blur-md shadow-2xl rounded-2xl">
                  <CardContent className="p-5 sm:p-7 space-y-6">
                    {/* Room Name */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="room-name" className="text-xs sm:text-sm font-semibold text-zinc-200">
                          Room Name <span className="text-violet-400">*</span>
                        </Label>
                        <span className="text-[11px] text-zinc-500">{roomName.length}/100</span>
                      </div>
                      <Input
                        id="room-name"
                        required
                        maxLength={100}
                        value={roomName}
                        onChange={(e) => {
                          setRoomName(e.target.value);
                          if (errorMessage) setErrorMessage("");
                        }}
                        placeholder="e.g. AI Product Leaders Debate, Sunday Practice Session"
                        className="h-10 border-white/10 bg-[#1c1b22] text-xs sm:text-sm text-[#fafafa] placeholder:text-zinc-500 focus-visible:border-violet-500 focus-visible:ring-1 focus-visible:ring-violet-500/50"
                      />
                    </div>

                    {/* Topic Suggestions Chips */}
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                        <Lightbulb className="size-3.5 text-amber-400" />
                        <span>Quick Topic Ideas:</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {TOPIC_SUGGESTIONS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => handleApplyPreset(preset)}
                            className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-zinc-300 hover:border-violet-500/40 hover:bg-violet-500/10 hover:text-white transition-all cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Discussion Topic */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="room-topic" className="text-xs sm:text-sm font-semibold text-zinc-200">
                          Discussion Topic / Motion <span className="text-violet-400">*</span>
                        </Label>
                        <span className="text-[11px] text-zinc-500">{topic.length}/300</span>
                      </div>
                      <Input
                        id="room-topic"
                        required
                        maxLength={300}
                        value={topic}
                        onChange={(e) => {
                          setTopic(e.target.value);
                          if (errorMessage) setErrorMessage("");
                        }}
                        placeholder="e.g. Should algorithmic recommendation feeds be regulated by law?"
                        className="h-10 border-white/10 bg-[#1c1b22] text-xs sm:text-sm text-[#fafafa] placeholder:text-zinc-500 focus-visible:border-violet-500 focus-visible:ring-1 focus-visible:ring-violet-500/50"
                      />
                      <p className="text-[11px] text-zinc-500">
                        The central statement or question that participants will address during the GD.
                      </p>
                    </div>

                    {/* Description / Guidelines (Optional) */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="room-desc" className="text-xs sm:text-sm font-semibold text-zinc-200">
                          Context & Ground Rules <span className="text-zinc-500 font-normal">(optional)</span>
                        </Label>
                        <span className="text-[11px] text-zinc-500">{description.length}/500</span>
                      </div>
                      <Textarea
                        id="room-desc"
                        rows={3}
                        maxLength={500}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Add background context, discussion constraints, or focus questions for the participants..."
                        className="resize-none border-white/10 bg-[#1c1b22] text-xs sm:text-sm text-[#fafafa] placeholder:text-zinc-500 focus-visible:border-violet-500 focus-visible:ring-1 focus-visible:ring-violet-500/50"
                      />
                    </div>

                    {/* Duration Picker */}
                    <div className="space-y-2.5">
                      <Label className="text-xs sm:text-sm font-semibold text-zinc-200">
                        Session Duration
                      </Label>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                        {DURATION_OPTIONS.map((item) => {
                          const isSelected = durationMinutes === item.minutes;
                          return (
                            <button
                              key={item.minutes}
                              type="button"
                              onClick={() => setDurationMinutes(item.minutes)}
                              className={`relative flex flex-col items-center justify-center rounded-xl border p-2.5 sm:p-3 text-center transition-all cursor-pointer ${
                                isSelected
                                  ? "border-violet-500 bg-violet-600/20 text-white shadow-sm ring-1 ring-violet-500/40"
                                  : "border-white/10 bg-[#1c1b22] text-zinc-400 hover:border-white/20 hover:text-white"
                              }`}
                            >
                              {item.isPopular && (
                                <span className="absolute -top-2 rounded bg-violet-500 px-1.5 py-0.2 text-[9px] font-bold text-white uppercase tracking-wider">
                                  Default
                                </span>
                              )}
                              <span className="text-xs sm:text-sm font-bold">{item.label}</span>
                              <span className="mt-0.5 text-[10px] text-zinc-400">{item.sub}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Discussion Level / Format */}
                    <div className="space-y-2.5">
                      <Label className="text-xs sm:text-sm font-semibold text-zinc-200">
                        Discussion Level
                      </Label>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        {LEVEL_OPTIONS.map((opt) => {
                          const isSelected = level === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setLevel(opt.id)}
                              className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer ${
                                isSelected
                                  ? "border-violet-500 bg-violet-600/15 text-white ring-1 ring-violet-500/30"
                                  : "border-white/10 bg-[#1c1b22] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-zinc-100">{opt.label}</span>
                                {isSelected && <CheckCircle2 className="size-3.5 text-violet-400" />}
                              </div>
                              <span className="mt-1 text-[11px] leading-tight text-zinc-400">
                                {opt.desc}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Error Banner */}
                    {errorMessage && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300 animate-in fade-in duration-200"
                      >
                        <p>{errorMessage}</p>
                        {errorMessage.toLowerCase().includes("sign in") && (
                          <Link
                            to="/login"
                            className="mt-1 inline-block font-semibold text-white underline underline-offset-2 hover:text-violet-300"
                          >
                            Go to Sign In &rarr;
                          </Link>
                        )}
                      </div>
                    )}

                    {/* Submit Actions */}
                    <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-3 border-t border-white/10">
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => navigate("/join-room")}
                        className="w-full sm:w-auto text-xs sm:text-sm text-zinc-400 hover:text-white hover:bg-white/[0.06]"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full sm:w-auto h-11 px-6 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold text-xs sm:text-sm shadow-lg hover:from-violet-500 hover:to-indigo-500 hover:shadow-violet-600/20 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <span className="flex items-center gap-2">
                            <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                            <span>Creating Room...</span>
                          </span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <span>Create Room & Check Audio/Video</span>
                            <ArrowRight className="size-4" />
                          </span>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </form>
            </div>

            {/* Right Column: Live Card Preview & Host Capabilities */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
              {/* Preview Card */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span className="font-semibold uppercase tracking-wider text-zinc-300">
                    Live Room Card Preview
                  </span>
                  <span className="text-[11px] text-zinc-500">What participants will see</span>
                </div>

                <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#181622] via-[#15141d] to-[#121118] p-5 sm:p-6 shadow-2xl">
                  {/* Glowing decorative gradient corner */}
                  <div className="pointer-events-none absolute -right-12 -top-12 size-36 rounded-full bg-violet-600/20 blur-2xl" />

                  <div className="relative space-y-4">
                    {/* Eyebrow & Badges */}
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant="secondary"
                        className="border border-violet-500/30 bg-violet-500/10 text-violet-300 text-[11px] font-medium"
                      >
                        {level} GD
                      </Badge>
                      <Badge
                        variant="outline"
                        className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-[11px] font-medium"
                      >
                        Waiting for Host
                      </Badge>
                    </div>

                    {/* Room Name & Topic */}
                    <div>
                      <h2 className="text-lg font-bold text-white tracking-tight leading-snug">
                        {roomName.trim() || "Untitled Discussion Room"}
                      </h2>
                      <p className="mt-1 text-xs text-zinc-300 leading-relaxed font-medium">
                        {topic.trim() || "No topic specified yet. Enter a topic in the form to see it previewed here."}
                      </p>
                      {description.trim() && (
                        <p className="mt-2 text-[11px] text-zinc-400 line-clamp-2 italic">
                          &ldquo;{description.trim()}&rdquo;
                        </p>
                      )}
                    </div>

                    {/* Details row */}
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10 text-xs text-zinc-300">
                      <div className="flex items-center gap-2">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-300">
                          <Users className="size-3.5" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] text-zinc-500 leading-none">Host</p>
                          <p className="truncate font-semibold text-zinc-200 mt-0.5">
                            {hostDisplayName}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-300">
                          <Clock3 className="size-3.5" />
                        </div>
                        <div>
                          <p className="text-[10px] text-zinc-500 leading-none">Duration</p>
                          <p className="font-semibold text-zinc-200 mt-0.5">
                            {durationMinutes} minutes
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Host Perks / Tips Card */}
              <Card className="border-white/10 bg-[#121118]/70 backdrop-blur-md rounded-2xl">
                <CardContent className="p-5 space-y-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
                    <Shield className="size-4 text-violet-400" />
                    <span>Host Controls & Capabilities</span>
                  </div>

                  <ul className="space-y-2.5 text-xs text-zinc-400">
                    <li className="flex items-start gap-2.5">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-violet-300 text-[10px] font-bold mt-0.5">
                        1
                      </span>
                      <span>
                        <strong className="text-zinc-200">Participant Screening:</strong> When participants enter the room code, you can approve or decline them from the Waiting Queue.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-violet-300 text-[10px] font-bold mt-0.5">
                        2
                      </span>
                      <span>
                        <strong className="text-zinc-200">Live Timer Control:</strong> The discussion begins once you trigger &ldquo;Start Discussion&rdquo; when all participants are ready.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-violet-500/10 text-violet-300 text-[10px] font-bold mt-0.5">
                        3
                      </span>
                      <span>
                        <strong className="text-zinc-200">AI Scoring & Feedback:</strong> Transcripts are analyzed automatically for filler words, leadership, and relevance.
                      </span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
