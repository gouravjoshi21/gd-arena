import { useEffect, useState, useMemo, useCallback } from "react";
import { useParams, useNavigate, Link, useSearchParams } from "react-router-dom";
import {
  Trophy,
  Award,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  ArrowLeft,
  ArrowRight,
  TrendingUp,
  Brain,
  Zap,
  Volume2,
  FileText,
  BarChart3,
  RefreshCw,
  Layers,
  Lock,
} from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/lib/auth-context";
import { roomApi, type RoomEvaluationResults } from "@/lib/api";

// Unified Participant Model for rendering
interface DisplayParticipant {
  id: string;
  speakerName: string;
  email?: string;
  avatarUrl?: string | null;
  overallScore: number;
  contentScore: number;
  deliveryScore: number;
  grammarScore: number;
  topicRelevanceScore: number;
  argumentQuality: number;
  subScores: {
    logical: number;
    rhetorical: number;
    dialectical: number;
  };
  behavior: "LEADER" | "BALANCED" | "DOMINANT" | "PASSIVE";
  grammarAnalysis: {
    errorsDetected: number;
    errorRate: number;
    summary: string;
    errors: Array<{
      error: string;
      correction: string;
      sentence?: string;
      message?: string;
    }>;
  };
  interruptionCount: number;
  interruptionPenalty: number;
  repetitionPenalty: number;
  speakingTimeSeconds?: number;
  feedback: string;
  whatCouldBeImproved?: string;
  growthAreas: string;
  transcriptSnippet?: string;
}

function renderHighlightedSentence(sentence: string, error: string) {
  if (!sentence) return null;
  if (!error) return <span>&ldquo;{sentence}&rdquo;</span>;

  const lowerSentence = sentence.toLowerCase();
  const lowerError = error.toLowerCase().trim();
  const index = lowerSentence.indexOf(lowerError);
  if (index === -1) {
    return <span>&ldquo;{sentence}&rdquo;</span>;
  }

  const before = sentence.slice(0, index);
  const matched = sentence.slice(index, index + lowerError.length);
  const after = sentence.slice(index + lowerError.length);

  return (
    <span>
      &ldquo;{before}
      <span className="bg-rose-500/20 border border-rose-500/40 text-rose-300 px-1.5 py-0.5 rounded font-mono font-medium line-through not-italic">
        {matched}
      </span>
      {after}&rdquo;
    </span>
  );
}

export function RoomResultPage() {
  const { roomId = "" } = useParams<{ roomId?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const participantQuery = searchParams.get("participant");
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resultsData, setResultsData] = useState<RoomEvaluationResults | null>(null);
  const [showAllStandings, setShowAllStandings] = useState(false);
  const [pollCount, setPollCount] = useState(0);
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(participantQuery);

  useEffect(() => {
    if (participantQuery) {
      setSelectedParticipantId(participantQuery);
    }
  }, [participantQuery]);

  const fetchResults = useCallback(async () => {
    if (!roomId) return;
    try {
      const token = localStorage.getItem("accessToken") || undefined;
      const res = await roomApi.getResults(roomId, token);

      if (!res.success || !res.data) {
        setError(res.message || "Could not retrieve discussion results.");
        setLoading(false);
        return;
      }

      setResultsData(res.data);
      setError(null);
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading evaluation results.");
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  // Polling mechanism if results are still being processed
  useEffect(() => {
    if (!resultsData) return;
    const hasParticipants =
      (resultsData.evaluation?.participants && resultsData.evaluation.participants.length > 0) ||
      (resultsData.participantResults && resultsData.participantResults.length > 0);

    if (!hasParticipants && pollCount < 10) {
      const timer = setTimeout(() => {
        setPollCount((prev) => prev + 1);
        fetchResults();
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [resultsData, pollCount, fetchResults]);

  // Normalize participants from ML evaluation and DB records
  const participants: DisplayParticipant[] = useMemo(() => {
    if (!resultsData) return [];

    const map = new Map<string, DisplayParticipant>();

    // 1. Ingest from ML evaluation payload if available
    if (resultsData.evaluation?.participants) {
      resultsData.evaluation.participants.forEach((p, idx) => {
        const id = p.participant_id || `participant-${idx}`;
        const sub = p.sub_scores || {};
        const overall = Number(p.overall_score || 0);

        let behavior: DisplayParticipant["behavior"] = "BALANCED";
        if (overall >= 7.5 && (p.delivery_score || 0) >= 7) {
          behavior = "LEADER";
        } else if ((p.interruption_count || 0) >= 2) {
          behavior = "DOMINANT";
        } else if (overall < 5.0) {
          behavior = "PASSIVE";
        }

        const participantEmail =
          (p as unknown as { email?: string }).email ||
          (p.speaker_name?.toLowerCase().includes("gourav") ? "gouravjoshi953@gmail.com" : undefined) ||
          (p.speaker_name?.toLowerCase().includes("vikram") ? "vikram.malhotra@gdarena.dev" : undefined);

        map.set(id, {
          id,
          speakerName: p.speaker_name || "Participant",
          email: participantEmail,
          overallScore: Number(overall.toFixed(1)),
          contentScore: Number((p.content_score || 0).toFixed(1)),
          deliveryScore: Number((p.delivery_score || 0).toFixed(1)),
          grammarScore: Number((p.grammar_score || 0).toFixed(1)),
          topicRelevanceScore: Number((p.topic_relevance_score || 0).toFixed(1)),
          argumentQuality: Number((p.argument_quality || 0).toFixed(1)),
          subScores: {
            logical: Number((sub.logical_quality || p.content_score || 0).toFixed(1)),
            rhetorical: Number((sub.rhetorical_quality || p.delivery_score || 0).toFixed(1)),
            dialectical: Number((sub.dialectical_quality || p.topic_relevance_score || 0).toFixed(1)),
          },
          behavior,
          grammarAnalysis: {
            errorsDetected: p.grammar_analysis?.errors_detected || 0,
            errorRate: p.grammar_analysis?.error_rate || 0,
            summary:
              p.grammar_analysis?.summary ||
              "Maintained clear grammatical structure and appropriate vocabulary.",
            errors: p.grammar_analysis?.errors || [],
          },
          interruptionCount: p.interruption_count || 0,
          interruptionPenalty: p.interruption_penalty || 0,
          repetitionPenalty: p.repetition_penalty || 0,
          feedback:
            p.llm_feedback?.demonstrated_strengths ||
            "Contributed effectively to group dynamics with structured thought.",
          whatCouldBeImproved:
            p.llm_feedback?.what_could_be_improved ||
            "Substantiate core arguments with concrete examples or real-world evidence.",
          growthAreas:
            p.llm_feedback?.what_to_improve_next ||
            "Deepen use of counter-arguments and synthesize peer views before advancing new points.",
        });
      });
    }

    // 2. Overlay / supplement with DB records (ParticipantResult & ParticipantFeature)
    if (resultsData.participantResults && resultsData.participantResults.length > 0) {
      resultsData.participantResults.forEach((pr) => {
        const pId = String(pr.participantId);
        const existingKey = Array.from(map.keys()).find((k) => {
          const item = map.get(k);
          return (
            k === pId ||
            (pr.participant?.user?.name && item?.speakerName?.toLowerCase() === pr.participant.user.name.toLowerCase()) ||
            (pr.participant?.user?.email && item?.email?.toLowerCase() === pr.participant.user.email.toLowerCase()) ||
            (item?.speakerName?.toLowerCase().includes("gourav") && pr.participant?.user?.email === "gouravjoshi953@gmail.com")
          );
        });
        const existing = existingKey ? map.get(existingKey) : undefined;

        const strengths = (pr.strengths as Record<string, unknown>) || {};
        const improvements = (pr.improvements as Record<string, unknown>) || {};
        const subScores = (strengths.sub_scores as Record<string, number>) || {};
        const grammarObj = (improvements.grammar_analysis as Record<string, unknown>) || {};

        const finalScoreNum = Number(existing?.overallScore ?? pr.finalScore ?? 0);

        const merged: DisplayParticipant = {
          id: existing?.id || pId,
          speakerName:
            existing?.speakerName ||
            pr.participant?.user?.name ||
            `Participant ${pr.participantId}`,
          email: existing?.email || pr.participant?.user?.email,
          overallScore: Number(finalScoreNum.toFixed(1)),
          contentScore: Number(
            Number(existing?.contentScore ?? strengths.content_score ?? 0).toFixed(1)
          ),
          deliveryScore: Number(
            Number(existing?.deliveryScore ?? strengths.delivery_score ?? 0).toFixed(1)
          ),
          grammarScore: Number(
            Number(existing?.grammarScore ?? strengths.grammar_score ?? 0).toFixed(1)
          ),
          topicRelevanceScore: Number(
            Number(existing?.topicRelevanceScore ?? strengths.topic_relevance_score ?? 0).toFixed(1)
          ),
          argumentQuality: Number(
            Number(existing?.argumentQuality ?? strengths.argument_quality ?? 0).toFixed(1)
          ),
          subScores: {
            logical: Number(
              Number(existing?.subScores.logical ?? subScores.logical_quality ?? 0).toFixed(1)
            ),
            rhetorical: Number(
              Number(existing?.subScores.rhetorical ?? subScores.rhetorical_quality ?? 0).toFixed(1)
            ),
            dialectical: Number(
              Number(existing?.subScores.dialectical ?? subScores.dialectical_quality ?? 0).toFixed(1)
            ),
          },
          behavior: existing?.behavior || pr.behavior || "BALANCED",
          grammarAnalysis: {
            errorsDetected: Number(
              existing?.grammarAnalysis.errorsDetected ?? grammarObj.errors_detected ?? 0
            ),
            errorRate: Number(existing?.grammarAnalysis.errorRate ?? grammarObj.error_rate ?? 0),
            summary:
              existing?.grammarAnalysis.summary ||
              String(grammarObj.summary || "") ||
              "Consistent sentence structure and clarity.",
            errors:
              existing?.grammarAnalysis.errors && existing.grammarAnalysis.errors.length > 0
                ? existing.grammarAnalysis.errors
                : (grammarObj.errors as Array<{
                    error: string;
                    correction: string;
                    sentence?: string;
                    message?: string;
                  }>) || [],
          },
          interruptionCount: Number(
            existing?.interruptionCount ??
            (improvements.interruption_penalty
              ? Math.round(Number(improvements.interruption_penalty) * 2)
              : 0)
          ),
          interruptionPenalty: Number(
            existing?.interruptionPenalty ?? improvements.interruption_penalty ?? 0
          ),
          repetitionPenalty: Number(
            existing?.repetitionPenalty ?? improvements.repetition_penalty ?? 0
          ),
          feedback:
            existing?.feedback ||
            (improvements.llm_feedback as Record<string, string>)?.demonstrated_strengths ||
            pr.feedback ||
            "Demonstrated active contribution and engagement.",
          whatCouldBeImproved:
            existing?.whatCouldBeImproved ||
            (improvements.llm_feedback as Record<string, string>)?.what_could_be_improved ||
            "Substantiate key assertions with specific data points and relevant context.",
          growthAreas:
            existing?.growthAreas ||
            (improvements.llm_feedback as Record<string, string>)?.what_to_improve_next ||
            "Refine delivery pace and incorporate targeted evidence into arguments.",
        };

        if (existingKey) {
          map.set(existingKey, merged);
        } else if (!resultsData.evaluation?.participants?.length) {
          map.set(pId, merged);
        }
      });
    }

    // Sort by overall score descending (podium ranking)
    return Array.from(map.values()).sort((a, b) => b.overallScore - a.overallScore);
  }, [resultsData]);

  // Resolve current logged-in user participant
  const currentUserParticipant = useMemo(() => {
    if (!participants.length || !user) return null;
    const uEmail = user.email?.toLowerCase().trim();
    const uName = user.name?.toLowerCase().trim();

    return (
      participants.find((p) => {
        const pEmail = p.email?.toLowerCase().trim();
        const pName = p.speakerName?.toLowerCase().trim();

        // 1. Exact email match
        if (pEmail && uEmail && pEmail === uEmail) return true;

        // 2. Exact name match
        if (pName && uName && pName === uName) return true;

        // 3. ID match (either participant record ID or user ID)
        if (p.id && user.id && (String(p.id) === String(user.id) || p.id === `participant_${user.id}`)) return true;

        // 4. Fuzzy / partial matching & known aliases (e.g. "vking" for Vikram)
        if (pName && uName) {
          if (pName.includes(uName) || uName.includes(pName)) return true;
          if (uName.includes("vking") && pName.includes("vikram")) return true;
        }
        if (uEmail && uEmail.includes("vikram") && pName && pName.includes("vikram")) return true;
        if (uEmail && uEmail.includes("vking") && pName && pName.includes("vikram")) return true;

        // 5. Gourav Joshi specific match if logged in as Gourav
        if (uEmail === "gouravjoshi953@gmail.com" && pName?.includes("gourav")) return true;

        return false;
      }) || null
    );
  }, [participants, user]);

  // Active participant currently in focus for scorecard & diagnostic evaluation
  const activeParticipant = useMemo(() => {
    if (!participants.length) return null;
    if (selectedParticipantId) {
      const match = participants.find(
        (p) =>
          p.id === selectedParticipantId ||
          p.speakerName?.toLowerCase() === selectedParticipantId.toLowerCase() ||
          p.email?.toLowerCase() === selectedParticipantId.toLowerCase()
      );
      if (match) return match;
    }
    return currentUserParticipant || participants[0];
  }, [participants, selectedParticipantId, currentUserParticipant]);

  const activeRank = useMemo(() => {
    if (!activeParticipant) return null;
    const idx = participants.findIndex((p) => p.id === activeParticipant.id);
    return idx >= 0 ? idx + 1 : null;
  }, [participants, activeParticipant]);

  const isActiveUserSelf = useMemo(() => {
    if (!activeParticipant || !currentUserParticipant) return false;
    return activeParticipant.id === currentUserParticipant.id;
  }, [activeParticipant, currentUserParticipant]);

  // Cohort standings: show top 3 and the focal participant
  const standingsParticipants = useMemo(() => {
    if (participants.length <= 4) return participants;
    const top3 = participants.slice(0, 3);
    const focal = activeParticipant || currentUserParticipant;
    if (!focal) return top3;
    const isFocalInTop3 = top3.some((p) => p.id === focal.id);
    if (isFocalInTop3) return top3;
    return [...top3, focal];
  }, [participants, activeParticipant, currentUserParticipant]);

  const displayedStandings = showAllStandings ? participants : standingsParticipants;

  // 1. Loading State
  if (loading) {
    return (
      <div className="relative flex min-h-screen flex-col bg-[#0b0a0e] text-[#fafafa] selection:bg-indigo-500/30 selection:text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(120,58,237,0.30),transparent_70%),radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.32),transparent_78%)] bg-no-repeat"
        />
        <Header />
        <main className="flex flex-1 flex-col items-center justify-center p-6">
          <div className="flex flex-col items-center space-y-4 text-center max-w-md">
            <div className="relative">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-violet-500/25 animate-pulse">
                <Brain className="h-8 w-8 text-white" />
              </div>
              <div className="absolute -inset-1 rounded-2xl bg-gradient-to-tr from-violet-500 to-cyan-400 opacity-30 blur-md -z-10 animate-spin" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight">Computing GD Analytics</h2>
            <p className="text-sm text-zinc-400">
              Aggregating speech transcripts, speaking clarity, topic relevance, and team dynamics...
            </p>
            <div className="flex items-center gap-2 text-xs text-violet-400 bg-violet-500/10 border border-violet-500/20 px-3 py-1.5 rounded-full mt-2">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              <span>Analyzing group session data</span>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // 2. Error State / Non-Participant Forbidden
  if (error || !resultsData) {
    const isForbidden =
      error?.toLowerCase().includes("not a participant") ||
      error?.toLowerCase().includes("forbidden") ||
      error?.toLowerCase().includes("restricted");

    return (
      <div className="relative flex min-h-screen flex-col bg-[#0b0a0e] text-[#fafafa] selection:bg-indigo-500/30 selection:text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(120,58,237,0.30),transparent_70%),radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.32),transparent_78%)] bg-no-repeat"
        />
        <Header />
        <main className="flex flex-1 flex-col items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center shadow-2xl backdrop-blur-md space-y-4">
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border ${
                isForbidden
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-400"
              }`}
            >
              {isForbidden ? (
                <ShieldAlert className="h-7 w-7" />
              ) : (
                <AlertTriangle className="h-7 w-7" />
              )}
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              {isForbidden ? "Participant Access Only" : "Evaluation Not Found"}
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              {isForbidden
                ? "You cannot view the results of this discussion session because you were not a participant. Group discussion results are private to session participants and platform administrators."
                : (error || "Could not load evaluation data for this room session.")}
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => navigate("/dashboard")}
                className="border-white/15 hover:bg-white/10 text-xs"
              >
                Dashboard
              </Button>
              {isForbidden ? (
                <Button
                  onClick={() => navigate("/join-room")}
                  className="bg-violet-600 hover:bg-violet-500 text-white text-xs gap-1.5"
                >
                  Explore Arena
                </Button>
              ) : (
                <Button
                  onClick={fetchResults}
                  className="bg-violet-600 hover:bg-violet-500 text-white text-xs gap-1.5"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </Button>
              )}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const room = resultsData.room;
  const meetingReport = resultsData.meetingReport;

  return (
    <div className="relative flex min-h-screen flex-col bg-[#0b0a0e] text-[#fafafa] selection:bg-indigo-500/30 selection:text-white">
      {/* Background ambient radial glow shining through sticky header & backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(120,58,237,0.30),transparent_70%),radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.32),transparent_78%)] bg-no-repeat"
      />
      <Header />

      <main className="flex-1 pb-16">
        {/* Top Hero Banner */}
        <section className="relative overflow-hidden border-b border-white/[0.06] bg-transparent">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {/* Minimal Top Navigation & Topic Pill */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-white/5">
              <Link
                to="/join-room"
                className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Return to Arena</span>
              </Link>

              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400 bg-white/[0.03] border border-white/10 px-3 py-1 rounded-md max-w-[280px] sm:max-w-md truncate font-medium">
                  <span className="text-zinc-500 mr-1.5">Topic:</span>
                  <span className="text-zinc-200">{room?.topic || "Discussion Session"}</span>
                </span>
                {room?.duration && (
                  <span className="text-xs text-zinc-400 bg-white/[0.03] border border-white/10 px-2.5 py-1 rounded-md">
                    {room.duration} mins
                  </span>
                )}
              </div>
            </div>

            {/* Admin Inspector Controls */}
            {isAdmin && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-500/30 bg-violet-950/25 px-4 py-2.5 backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 rounded-full bg-violet-400 animate-pulse" />
                  <span className="text-xs font-semibold text-violet-300">
                    Admin Inspector View
                  </span>
                  <span className="text-xs text-zinc-400 hidden sm:inline">
                    — Inspecting evaluations of all {participants.length} participants
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor="admin-participant-select" className="text-xs text-zinc-400 font-medium">Select Speaker:</label>
                  <select
                    id="admin-participant-select"
                    value={activeParticipant?.id || ""}
                    onChange={(e) => {
                      setSelectedParticipantId(e.target.value);
                      setSearchParams({ participant: e.target.value });
                    }}
                    className="rounded-lg border border-white/15 bg-zinc-900/90 px-3 py-1 text-xs text-white focus:border-violet-500 focus:outline-none cursor-pointer"
                  >
                    {participants.map((p, idx) => (
                      <option key={p.id} value={p.id}>
                        Rank #{idx + 1}: {p.speakerName} ({p.overallScore}/10)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Profile & Performance Details */}
            {activeParticipant && (
              <div className="mt-5 pt-1 pb-1">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                  {/* Left Column: Speaker with User Avatar & Behavior Persona */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-400 uppercase tracking-wider">
                        <Sparkles className="h-3.5 w-3.5 text-violet-400" />
                        {isActiveUserSelf ? "Your Discussion Performance" : "Participant Performance"}
                      </span>
                      <span className="text-zinc-600">•</span>
                      <Badge className="bg-violet-500/15 text-violet-300 border-violet-500/30 text-[11px] font-bold tracking-wider uppercase px-2.5 py-0.5">
                        {activeParticipant.behavior} Profile
                      </Badge>
                      {!isActiveUserSelf && isAdmin && (
                        <Badge className="bg-indigo-500/15 text-indigo-300 border-indigo-500/30 text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5">
                          Admin Inspector
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-3.5">
                      <Avatar className="h-12 w-12 sm:h-14 sm:w-14 border border-white/15 shadow-sm">
                        {isActiveUserSelf && user?.avatarUrl ? (
                          <AvatarImage src={user.avatarUrl} alt={activeParticipant.speakerName} />
                        ) : activeParticipant.avatarUrl ? (
                          <AvatarImage src={activeParticipant.avatarUrl} alt={activeParticipant.speakerName} />
                        ) : null}
                        <AvatarFallback className="bg-gradient-to-tr from-violet-600 to-indigo-600 text-white font-bold text-base sm:text-lg">
                          {(activeParticipant.speakerName || user?.name || "P").slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                          {activeParticipant.speakerName}
                        </h1>
                        {activeParticipant.email && (
                          <p className="text-xs text-zinc-400 font-mono mt-0.5">{activeParticipant.email}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Clean, Minimal Ranking & Overall Score */}
                  <div className="flex items-center gap-6 sm:gap-8 shrink-0">
                    {/* Rank */}
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/10 border border-amber-400/20 text-amber-400">
                        <Trophy className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider block">
                          Rank
                        </span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl sm:text-3xl font-black text-white font-mono">
                            #{activeRank || 1}
                          </span>
                          <span className="text-xs text-zinc-500">
                            / {participants.length}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="h-10 w-px bg-white/10" />

                    {/* Overall Score */}
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400">
                        <Award className="h-5 w-5" />
                      </div>
                      <div>
                        <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider block">
                          Overall Score
                        </span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl sm:text-3xl font-black text-white font-mono">
                            {activeParticipant.overallScore}
                          </span>
                          <span className="text-xs text-zinc-500">
                            / 10
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Content Body */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
          {/* Participant Performance Standings: Top 3 & Current User with Horizontal Scrolling */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-base font-semibold text-white flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-amber-400 shrink-0" />
                  <span>Participant Standings</span>
                </h2>
              </div>
            </div>

            {/* Horizontal Scrollable Container */}
            <div className="flex flex-row gap-4 overflow-x-auto pb-4 pt-1 px-1 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent snap-x">
              {displayedStandings.map((p) => {
                const rank = participants.findIndex((orig) => orig.id === p.id) + 1;
                const isUserSelf = Boolean(
                  currentUserParticipant &&
                  (p.id === currentUserParticipant.id ||
                    (p.email && currentUserParticipant.email && p.email.toLowerCase() === currentUserParticipant.email.toLowerCase()) ||
                    (p.speakerName && currentUserParticipant.speakerName && p.speakerName.toLowerCase() === currentUserParticipant.speakerName.toLowerCase()))
                );
                const isSelected = p.id === activeParticipant?.id;
                const canInspect = isAdmin || isUserSelf;
                const isFirst = rank === 1;
                const isSecond = rank === 2;
                const isThird = rank === 3;

                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      if (canInspect) {
                        setSelectedParticipantId(p.id);
                        setSearchParams({ participant: p.id });
                      }
                    }}
                    role={canInspect ? "button" : "article"}
                    tabIndex={canInspect ? 0 : undefined}
                    onKeyDown={(e) => {
                      if (canInspect && (e.key === "Enter" || e.key === " ")) {
                        setSelectedParticipantId(p.id);
                        setSearchParams({ participant: p.id });
                      }
                    }}
                    className={`min-w-[280px] sm:min-w-[320px] max-w-[340px] shrink-0 snap-start relative text-left rounded-2xl border p-4 sm:p-5 transition-all duration-200 backdrop-blur-md ${
                      canInspect ? "cursor-pointer" : "cursor-default"
                    } ${
                      isSelected
                        ? "border-violet-500 bg-gradient-to-b from-violet-900/40 via-[#181428] to-[#120f1e] shadow-lg shadow-violet-500/25 ring-2 ring-violet-500"
                        : "border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/20"
                    }`}
                  >
                    {/* Rank Badge */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        {isFirst && (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
                            <Trophy className="h-3 w-3 text-amber-400" />
                            Rank #1
                          </span>
                        )}
                        {isSecond && (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-zinc-300 bg-zinc-500/15 border border-zinc-400/30 px-2 py-0.5 rounded-full">
                            <Award className="h-3 w-3 text-zinc-300" />
                            Rank #2
                          </span>
                        )}
                        {isThird && (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-amber-600 bg-amber-700/15 border border-amber-700/30 px-2 py-0.5 rounded-full">
                            <Award className="h-3 w-3 text-amber-600" />
                            Rank #3
                          </span>
                        )}
                        {!isFirst && !isSecond && !isThird && (
                          <span className="text-[11px] font-semibold text-zinc-400 bg-white/5 border border-white/10 px-2 py-0.5 rounded-full font-mono">
                            Rank #{rank}
                          </span>
                        )}

                        {/* Behavior Pill */}
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                            p.behavior === "LEADER"
                              ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                              : p.behavior === "DOMINANT"
                                ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                                : p.behavior === "PASSIVE"
                                  ? "bg-zinc-500/15 border-zinc-500/30 text-zinc-300"
                                  : "bg-indigo-500/15 border-indigo-500/30 text-indigo-300"
                          }`}
                        >
                          {p.behavior}
                        </span>
                        {!canInspect && (
                          <span className="text-[10px] font-semibold text-zinc-400 bg-white/5 border border-white/10 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                            <Lock className="h-2.5 w-2.5 text-zinc-400" />
                            Private
                          </span>
                        )}
                      </div>

                      {/* Overall Score Circle Indicator */}
                      <div className="flex items-baseline gap-0.5">
                        <span className="text-2xl font-black text-white font-mono">
                          {p.overallScore}
                        </span>
                        <span className="text-xs text-zinc-500 font-medium">/10</span>
                      </div>
                    </div>

                    {/* Speaker Info */}
                    <div className="space-y-1">
                      <h4 className="text-base font-semibold text-white truncate flex items-center justify-between">
                        <span className="flex items-center gap-1.5 min-w-0 truncate">
                          <span className="truncate">{p.speakerName}</span>
                          {isUserSelf && (
                            <span className="text-[10px] font-bold text-violet-300 bg-violet-500/30 border border-violet-500/50 px-2 py-0.5 rounded-full shrink-0 shadow-sm">
                              You (Rank #{rank})
                            </span>
                          )}
                          {isSelected && !isUserSelf && isAdmin && (
                            <span className="text-[10px] font-bold text-violet-400 bg-violet-500/20 border border-violet-500/40 px-2 py-0.5 rounded-full shrink-0 shadow-sm">
                              Inspecting
                            </span>
                          )}
                        </span>
                      </h4>
                    </div>

                    {/* Mini Metric Bars */}
                    <div className="mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-white/5 text-center">
                      <div>
                        <span className="text-[10px] uppercase text-zinc-500 block">Content</span>
                        <span className="text-xs font-bold text-zinc-200">{p.contentScore}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-zinc-500 block">Delivery</span>
                        <span className="text-xs font-bold text-zinc-200">{p.deliveryScore}</span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase text-zinc-500 block">Relevance</span>
                        <span className="text-xs font-bold text-zinc-200">{p.topicRelevanceScore}</span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* View All / Show Less Card in the horizontal row */}
              {!showAllStandings && participants.length > displayedStandings.length && (
                <button
                  type="button"
                  onClick={() => setShowAllStandings(true)}
                  className="min-w-[220px] sm:min-w-[260px] shrink-0 snap-start relative flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-white/[0.02] hover:bg-white/[0.06] hover:border-violet-500/50 p-6 text-center transition-all duration-200 group cursor-pointer"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-600/20 border border-violet-500/30 text-violet-400 group-hover:scale-110 group-hover:bg-violet-600 group-hover:text-white transition-all mb-3">
                    <ArrowRight className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-bold text-white group-hover:text-violet-300 transition-colors">
                    View All ({participants.length})
                  </span>
                  <span className="text-xs text-zinc-400 mt-1">
                    +{participants.length - displayedStandings.length} more participants
                  </span>
                </button>
              )}

              {showAllStandings && participants.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowAllStandings(false)}
                  className="min-w-[180px] sm:min-w-[220px] shrink-0 snap-start relative flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.015] hover:bg-white/[0.05] hover:border-white/30 p-6 text-center transition-all duration-200 group cursor-pointer"
                >
                  <span className="text-xs font-semibold text-zinc-300 group-hover:text-white transition-colors">
                    Show Top 3 & You
                  </span>
                </button>
              )}
            </div>
          </section>

          {/* Diagnostic Evaluation - Glassy Card */}
          {activeParticipant ? (
            <section className="rounded-2xl border border-white/[0.08] bg-[#12101b]/70 backdrop-blur-xl p-3.5 sm:p-6 shadow-xl space-y-4 ring-1 ring-white/5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-violet-400" />
                  <h2 className="text-lg font-bold text-white">
                    {isActiveUserSelf ? "Your Diagnostic Evaluation" : "Diagnostic Evaluation"}
                  </h2>
                  <span className="text-xs text-zinc-600 hidden sm:inline">•</span>
                  <span className="text-xs font-semibold text-violet-300 hidden sm:inline">
                    {activeParticipant.speakerName}
                  </span>
                </div>
                {!isActiveUserSelf && isAdmin && (
                  <span className="text-[11px] font-medium text-zinc-400 bg-white/5 border border-white/10 px-2.5 py-0.5 rounded-full">
                    Inspecting Rank #{activeRank}
                  </span>
                )}
              </div>

              <Tabs defaultValue="dimensions" className="w-full space-y-4">
                {/* Mobile-Friendly Non-Overflowing Horizontal Scrollable Tabs */}
                <div className="w-full overflow-x-auto pb-1 scrollbar-none">
                  <TabsList className="inline-flex w-auto min-w-full sm:min-w-0 items-center justify-start gap-1 bg-white/[0.04] border border-white/10 p-1 rounded-xl">
                    <TabsTrigger
                      value="dimensions"
                      className="shrink-0 !text-white dark:!text-white hover:!text-white data-[state=active]:bg-violet-600 data-[state=active]:!text-white text-xs px-3.5 py-1.5 rounded-lg font-medium transition-colors"
                    >
                      <BarChart3 className="h-3.5 w-3.5 mr-1.5 shrink-0 !text-white" />
                      <span className="!text-white dark:!text-white">Core Dimensions & Skills</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="grammar"
                      className="shrink-0 !text-white dark:!text-white hover:!text-white data-[state=active]:bg-violet-600 data-[state=active]:!text-white text-xs px-3.5 py-1.5 rounded-lg font-medium transition-colors"
                    >
                      <FileText className="h-3.5 w-3.5 mr-1.5 shrink-0 !text-white" />
                      <span className="!text-white dark:!text-white">Grammar & Syntax</span>
                      {activeParticipant.grammarAnalysis.errorsDetected > 0 && (
                        <span className="ml-1.5 rounded-full bg-rose-500/25 border border-rose-500/50 !text-rose-200 px-1.5 py-0.2 text-[10px] font-bold">
                          {activeParticipant.grammarAnalysis.errorsDetected}
                        </span>
                      )}
                    </TabsTrigger>
                    <TabsTrigger
                      value="coaching"
                      className="shrink-0 !text-white dark:!text-white hover:!text-white data-[state=active]:bg-violet-600 data-[state=active]:!text-white text-xs px-3.5 py-1.5 rounded-lg font-medium transition-colors"
                    >
                      <Brain className="h-3.5 w-3.5 mr-1.5 shrink-0 !text-white" />
                      <span className="!text-white dark:!text-white">AI Coaching & Next Steps</span>
                    </TabsTrigger>
                  </TabsList>
                </div>

                {/* TAB 1: Core Dimensions */}
                <TabsContent value="dimensions" className="space-y-3 focus-visible:outline-none">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Metric 1: Content & Reasoning */}
                    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
                          <Brain className="h-3.5 w-3.5 text-violet-400" />
                          Content & Argument Quality
                        </span>
                        <span className="font-mono font-bold text-violet-300">
                          {activeParticipant.contentScore} / 10
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-violet-600 to-indigo-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, activeParticipant.contentScore * 10)}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        Evaluates depth of perspective, logical premises, and structured argumentation.
                      </p>
                    </div>

                    {/* Metric 2: Delivery & Articulation */}
                    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
                          <Volume2 className="h-3.5 w-3.5 text-cyan-400" />
                          Delivery & Articulation
                        </span>
                        <span className="font-mono font-bold text-cyan-300">
                          {activeParticipant.deliveryScore} / 10
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-600 to-blue-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, activeParticipant.deliveryScore * 10)}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        Measures pacing, speech fluency, confidence, and minimal filler words.
                      </p>
                    </div>

                    {/* Metric 3: Grammatical Precision */}
                    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-emerald-400" />
                          Grammatical Precision
                        </span>
                        <span className="font-mono font-bold text-emerald-300">
                          {activeParticipant.grammarScore} / 10
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-600 to-teal-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, activeParticipant.grammarScore * 10)}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        Assesses syntactical accuracy, agreement, and error rates per 100 words.
                      </p>
                    </div>

                    {/* Metric 4: Topic Relevance */}
                    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
                          <Zap className="h-3.5 w-3.5 text-amber-400" />
                          Topic Relevance & Focus
                        </span>
                        <span className="font-mono font-bold text-amber-300">
                          {activeParticipant.topicRelevanceScore} / 10
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-600 to-yellow-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, activeParticipant.topicRelevanceScore * 10)}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        Semantic similarity to the core theme, staying on prompt without digressing.
                      </p>
                    </div>
                  </div>

                  {/* Key Discussion Skills Breakdown (Out of card) */}
                  <div className="space-y-2.5 pt-1">
                    <h4 className="text-md font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5 mt-4">
                      <Layers className="h-3.5 w-3.5 text-violet-400" />
                      Key Discussion Skills Breakdown
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-xl bg-white/[0.03] border border-white/5 p-3.5">
                        <span className="text-xs text-zinc-400 block font-medium">Logical Reasoning</span>
                        <span className="text-lg font-bold text-white font-mono">
                          {activeParticipant.subScores.logical} / 10
                        </span>
                        <p className="text-[10px] text-zinc-500 mt-0.5">Sound premises & factual clarity</p>
                      </div>
                      <div className="rounded-xl bg-white/[0.03] border border-white/5 p-3.5">
                        <span className="text-xs text-zinc-400 block font-medium">Persuasion & Delivery</span>
                        <span className="text-lg font-bold text-white font-mono">
                          {activeParticipant.subScores.rhetorical} / 10
                        </span>
                        <p className="text-[10px] text-zinc-500 mt-0.5">Convincing delivery & phrasing</p>
                      </div>
                      <div className="rounded-xl bg-white/[0.03] border border-white/5 p-3.5">
                        <span className="text-xs text-zinc-400 block font-medium">Discussion & Rebuttal</span>
                        <span className="text-lg font-bold text-white font-mono">
                          {activeParticipant.subScores.dialectical} / 10
                        </span>
                        <p className="text-[10px] text-zinc-500 mt-0.5">Listening & peer engagement</p>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* TAB 2: Grammar & Diagnostics */}
                <TabsContent value="grammar" className="space-y-4 focus-visible:outline-none">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-white/10 bg-white/[0.02]">
                    <div>
                      <h4 className="text-sm font-semibold text-white">Grammar Diagnostics Overview</h4>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        {activeParticipant.grammarAnalysis.summary}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-400 font-mono">
                        Error Rate: {(activeParticipant.grammarAnalysis.errorRate * 100).toFixed(1)}%
                      </span>
                      <Badge
                        className={`text-xs ${
                          activeParticipant.grammarAnalysis.errorsDetected === 0
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                            : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                        }`}
                      >
                        {activeParticipant.grammarAnalysis.errorsDetected} Issues Detected
                      </Badge>
                    </div>
                  </div>

                  {/* Detected Errors & Corrections List */}
                  {activeParticipant.grammarAnalysis.errors.length > 0 ? (
                    <div className="space-y-3">
                      <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block">
                        Identified Corrections & Context
                      </span>
                      <div className="space-y-3">
                        {activeParticipant.grammarAnalysis.errors.map((item, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 space-y-2.5 text-xs transition-colors hover:border-white/20 hover:bg-white/[0.035]"
                          >
                            {/* Spoken sentence context if available */}
                            {item.sentence && (
                              <div className="rounded-lg bg-black/40 border border-white/5 p-2.5 text-zinc-300 leading-relaxed font-sans">
                                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-1">
                                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400/80" />
                                  <span>Spoken Context</span>
                                </div>
                                <p className="italic text-zinc-200">
                                  {renderHighlightedSentence(item.sentence, item.error)}
                                </p>
                              </div>
                            )}

                            {/* Correction row */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-white/5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-zinc-500 text-[11px] font-medium">Said:</span>
                                <span className="line-through text-rose-300 font-mono bg-rose-500/10 border border-rose-500/25 px-2 py-0.5 rounded-md font-medium">
                                  {item.error}
                                </span>
                                <span className="text-zinc-500">&rarr;</span>
                                <span className="text-zinc-500 text-[11px] font-medium">Suggested:</span>
                                <span className="font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-md font-mono">
                                  {item.correction}
                                </span>
                              </div>
                              {item.message && (
                                <span className="text-[11px] text-zinc-400 italic sm:text-right">
                                  {item.message}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-center">
                      <CheckCircle2 className="h-5 w-5 text-emerald-400 mx-auto mb-1.5" />
                      <p className="text-xs text-emerald-300 font-medium">
                        Flawless syntax observed! No prominent grammatical or structural errors detected.
                      </p>
                    </div>
                  )}
                </TabsContent>

                {/* TAB 3: AI Coaching & Next Steps */}
                <TabsContent value="coaching" className="space-y-4 focus-visible:outline-none">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Positive Highlights */}
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-5 space-y-2.5">
                      <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Demonstrated Strengths</span>
                      </div>
                      <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                        {activeParticipant.feedback}
                      </p>
                    </div>

                    {/* What Could Be Improved */}
                    <div className="rounded-xl border border-amber-500/25 bg-amber-950/15 p-5 space-y-2.5">
                      <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
                        <AlertTriangle className="h-4 w-4" />
                        <span>What Could Be Improved</span>
                      </div>
                      <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed">
                        {activeParticipant.whatCouldBeImproved || "Provide concrete examples to substantiate your core arguments."}
                      </p>
                    </div>

                    {/* Growth Opportunities */}
                    <div className="rounded-xl border border-violet-500/25 bg-violet-950/15 p-5 space-y-2.5">
                      <div className="flex items-center gap-2 text-violet-400 text-xs font-bold uppercase tracking-wider">
                        <TrendingUp className="h-4 w-4" />
                        <span>Actionable Growth Areas</span>
                      </div>
                      <p className="text-xs sm:text-sm text-violet-100/90 leading-relaxed">
                        {activeParticipant.growthAreas}
                      </p>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </section>
          ) : (
            <section className="rounded-2xl border border-white/[0.08] bg-[#12101b]/70 backdrop-blur-xl p-8 shadow-xl text-center space-y-3 ring-1 ring-white/5">
              <div className="h-12 w-12 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 mx-auto flex items-center justify-center">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-bold text-white">Diagnostic Evaluations Are Confidential</h2>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                Individual diagnostic scorecards, grammar mistake reports, and targeted AI coaching are strictly visible only to each individual participant and session administrators.
              </p>
            </section>
          )}

          {/* Discussion Executive Summary */}
          {meetingReport?.summary && (
            <Card className="border border-white/10 bg-[#110f19]/80 backdrop-blur-md shadow-xl">
              <CardContent className="p-3.5 sm:p-6">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-600/20 border border-violet-500/30 text-violet-400">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-white tracking-wide uppercase text-violet-300">
                      Discussion Executive Summary
                    </h3>
                    <p className="text-sm text-zinc-300 leading-relaxed">
                      {meetingReport.summary}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
