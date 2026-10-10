import { useState, useEffect, useCallback } from "react";
import {
  LiveKitRoom,
  VideoConference,
  RoomAudioRenderer,
} from "@livekit/components-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { livekitApi } from "@/lib/api";
import {
  Video,
  Mic,
  MicOff,
  VideoOff,
  Radio,
  Users,
  Sparkles,
  ArrowLeft,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Zap,
} from "lucide-react";

interface ConnectionDetails {
  token: string;
  url: string;
  room: string;
  username: string;
}

export function ArenaPage() {
  const [room, setRoom] = useState("arena-room-1");
  const [username, setUsername] = useState("User A");
  const [enableVideo, setEnableVideo] = useState(true);
  const [enableAudio, setEnableAudio] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [connectionDetails, setConnectionDetails] = useState<ConnectionDetails | null>(null);
  const [backendConfigured, setBackendConfigured] = useState<boolean | null>(null);
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [isSecureContext, setIsSecureContext] = useState(true);

  // Check if browser context is secure for camera/mic permissions
  useEffect(() => {
    if (typeof window !== "undefined") {
      const isLocal =
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1";
      if (!isLocal && !window.isSecureContext) {
        setIsSecureContext(false);
      }
    }
  }, []);

  // Check if backend has LiveKit credentials configured
  useEffect(() => {
    let mounted = true;
    livekitApi
      .getStatus()
      .then((res) => {
        if (mounted && res.success && res.data) {
          setBackendConfigured(res.data.isConfigured);
          setServerUrl(res.data.serverUrl);
        }
      })
      .catch(() => {
        if (mounted) setBackendConfigured(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleJoin = useCallback(
    async (overrideName?: string) => {
      const activeName = overrideName || username;
      if (!activeName.trim()) {
        setErrorMessage("Please enter a username or select a test participant.");
        return;
      }
      if (!room.trim()) {
        setErrorMessage("Please enter a room name.");
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const response = await livekitApi.getToken(room.trim(), activeName.trim());

        if (response.success && response.data) {
          setConnectionDetails({
            token: response.data.token,
            url: response.data.url,
            room: response.data.room,
            username: response.data.username,
          });
        } else {
          setErrorMessage(
            response.message ||
              "Failed to obtain LiveKit token. Check if LiveKit credentials are added in apps/backend/.env"
          );
        }
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Network error connecting to backend token service."
        );
      } finally {
        setIsLoading(false);
      }
    },
    [room, username]
  );

  const handleQuickJoin = (quickName: string) => {
    setUsername(quickName);
    handleJoin(quickName);
  };

  const handleLeave = () => {
    setConnectionDetails(null);
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      {/* Background Ambience */}
      <div className="fixed inset-0 -z-10 h-full w-full bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.25),rgba(255,255,255,0))]" />

      {!connectionDetails && <Header />}

      <main className="flex-1 flex flex-col">
        {connectionDetails ? (
          /* ================= ACTIVE LIVEKIT VIDEO ROOM ================= */
          <div className="fixed inset-0 z-50 flex flex-col h-screen w-screen bg-slate-950 overflow-hidden">
            {/* Top Room Navigation Bar */}
            <div className="h-14 shrink-0 border-b border-white/10 bg-slate-900/90 backdrop-blur px-4 flex items-center justify-between z-20">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleLeave}
                  className="text-slate-300 hover:text-white hover:bg-white/10 gap-1.5"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Leave Arena
                </Button>
                <div className="h-4 w-px bg-white/20" />
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="border-emerald-500/40 text-emerald-400 bg-emerald-500/10 gap-1 px-2.5 py-0.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    LIVE
                  </Badge>
                  <span className="text-sm font-semibold tracking-wide text-white">
                    Room: {connectionDetails.room}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="bg-white/10 text-white/90 border-transparent gap-1.5 py-1 px-3">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  <span>{connectionDetails.username}</span>
                </Badge>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleLeave}
                  className="rounded-lg text-xs font-medium"
                >
                  Disconnect
                </Button>
              </div>
            </div>

            {/* LiveKit Video Conference Container */}
            <div className="flex-1 min-h-0 w-full relative overflow-hidden bg-slate-950 flex flex-col">
              <LiveKitRoom
                serverUrl={connectionDetails.url}
                token={connectionDetails.token}
                connect={true}
                video={enableVideo}
                audio={enableAudio}
                onDisconnected={handleLeave}
                data-lk-theme="default"
                className="h-full w-full flex-1 flex flex-col min-h-0"
              >
                <VideoConference />
                <RoomAudioRenderer />
              </LiveKitRoom>
            </div>
          </div>
        ) : (
          /* ================= LOBBY & JOIN SETUP ================= */
          <div className="container max-w-4xl mx-auto px-4 py-12 sm:py-16 flex-1 flex flex-col justify-center">
            <div className="text-center space-y-3 mb-8">
              <Badge variant="outline" className="px-3 py-1 border-primary/30 text-primary bg-primary/10">
                <Radio className="h-3.5 w-3.5 mr-1.5 animate-pulse text-emerald-500" />
                LiveKit Standalone WebRTC
              </Badge>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
                Live Discussion Arena
              </h1>
              <p className="text-muted-foreground text-sm sm:text-base max-w-lg mx-auto">
                Test real-time video, audio, and participant track subscription across multiple browser tabs without any complex setup.
              </p>
            </div>

            {/* LiveKit Cloud Status Notification */}
            {backendConfigured === false && (
              <div className="mb-6 p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-sm space-y-2">
                <div className="flex items-center gap-2 font-semibold text-amber-300">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
                  LiveKit Cloud Credentials Needed
                </div>
                <p className="text-xs sm:text-sm text-amber-200/90 leading-relaxed">
                  Your backend is running, but <code>LIVEKIT_URL</code>, <code>LIVEKIT_API_KEY</code>, and <code>LIVEKIT_API_SECRET</code> are not configured yet in <code>apps/backend/.env</code>.
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <a
                    href="https://cloud.livekit.io"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 px-3 py-1.5 rounded-lg transition"
                  >
                    Open LiveKit Cloud <ExternalLink className="h-3 w-3" />
                  </a>
                  <span className="text-xs text-amber-300/80">
                    Sign up free &rarr; Create project &rarr; Copy Keys to <code>apps/backend/.env</code>
                  </span>
                </div>
              </div>
            )}

            {backendConfigured === true && (
              <div className="mb-6 px-4 py-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-300 text-xs sm:text-sm flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span>LiveKit Cloud connected: <strong className="font-mono text-emerald-200">{serverUrl}</strong></span>
                </div>
                <Badge variant="outline" className="border-emerald-500/40 text-emerald-400 bg-emerald-500/20 text-[10px]">
                  Ready
                </Badge>
              </div>
            )}

            {/* Insecure Context (HTTP on mobile) Warning */}
            {!isSecureContext && (
              <div className="mb-6 p-4 rounded-2xl border border-rose-500/40 bg-rose-500/10 text-rose-200 text-sm space-y-2">
                <div className="flex items-center gap-2 font-semibold text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  Camera & Mic Disabled on HTTP (Browser Security)
                </div>
                <p className="text-xs sm:text-sm text-rose-200/90 leading-relaxed">
                  Mobile browsers (Chrome & Safari) block camera and microphone access on insecure <code>http://</code> connections. Please switch to <strong>HTTPS</strong> to enable your mobile camera and microphone.
                </p>
                <div className="pt-1">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      window.location.href = window.location.href.replace("http://", "https://");
                    }}
                    className="bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold h-8 px-3 gap-1.5"
                  >
                    Switch to HTTPS (https://...) <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            )}

            {/* Error Message */}
            {errorMessage && (
              <div className="mb-6 p-4 rounded-xl border border-destructive/40 bg-destructive/10 text-destructive text-sm flex items-start gap-2.5">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">Connection Error</p>
                  <p className="text-xs leading-relaxed opacity-90">{errorMessage}</p>
                </div>
              </div>
            )}

            {/* Main Join Card */}
            <Card className="border-border/60 shadow-xl bg-card/80 backdrop-blur-xl">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl sm:text-2xl font-bold flex items-center justify-between">
                  <span>Enter Room</span>
                  <Badge variant="secondary" className="font-normal text-xs">
                    Phase 1 Testing
                  </Badge>
                </CardTitle>
                <CardDescription>
                  Configure your room name and participant identity to join.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                {/* Room and Name Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="room-name" className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                      Room Name
                    </Label>
                    <Input
                      id="room-name"
                      value={room}
                      onChange={(e) => setRoom(e.target.value)}
                      placeholder="e.g. arena-room-1"
                      className="h-11 rounded-xl bg-background/50 border-input"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="user-name" className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                      Participant Name
                    </Label>
                    <Input
                      id="user-name"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="e.g. User A"
                      className="h-11 rounded-xl bg-background/50 border-input"
                    />
                  </div>
                </div>

                {/* Quick Join Presets for Multi-Tab Testing */}
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <Zap className="h-3.5 w-3.5 text-primary" />
                      1-Click Test Personas (for multi-browser test)
                    </span>
                    <span className="text-[11px] text-muted-foreground hidden sm:inline">Open in 2–3 tabs</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isLoading}
                      onClick={() => handleQuickJoin("User A")}
                      className="h-10 sm:h-11 rounded-xl border-border/80 hover:border-primary/50 hover:bg-primary/10 text-xs sm:text-sm font-medium px-1 sm:px-4"
                    >
                      User A
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isLoading}
                      onClick={() => handleQuickJoin("User B")}
                      className="h-10 sm:h-11 rounded-xl border-border/80 hover:border-primary/50 hover:bg-primary/10 text-xs sm:text-sm font-medium px-1 sm:px-4"
                    >
                      User B
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isLoading}
                      onClick={() => handleQuickJoin("User C")}
                      className="h-10 sm:h-11 rounded-xl border-border/80 hover:border-primary/50 hover:bg-primary/10 text-xs sm:text-sm font-medium px-1 sm:px-4"
                    >
                      User C
                    </Button>
                  </div>
                </div>

                {/* Initial Device Toggles */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-border/40">
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-3 w-full sm:w-auto">
                    <Button
                      type="button"
                      variant={enableAudio ? "secondary" : "outline"}
                      size="sm"
                      onClick={() => setEnableAudio(!enableAudio)}
                      className="rounded-xl gap-2 h-10 sm:h-9 text-xs font-medium border-border/80"
                    >
                      {enableAudio ? <Mic className="h-3.5 w-3.5 text-emerald-500" /> : <MicOff className="h-3.5 w-3.5 text-muted-foreground" />}
                      {enableAudio ? "Mic: ON" : "Mic: Muted"}
                    </Button>

                    <Button
                      type="button"
                      variant={enableVideo ? "secondary" : "outline"}
                      size="sm"
                      onClick={() => setEnableVideo(!enableVideo)}
                      className="rounded-xl gap-2 h-10 sm:h-9 text-xs font-medium border-border/80"
                    >
                      {enableVideo ? <Video className="h-3.5 w-3.5 text-emerald-500" /> : <VideoOff className="h-3.5 w-3.5 text-muted-foreground" />}
                      {enableVideo ? "Camera: ON" : "Camera: OFF"}
                    </Button>
                  </div>

                  <Button
                    onClick={() => handleJoin()}
                    disabled={isLoading}
                    className="h-11 px-8 rounded-xl font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-md transition-all w-full sm:w-auto"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2 justify-center">
                        <span className="h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                        Connecting...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2 justify-center">
                        Join Arena <Sparkles className="h-4 w-4" />
                      </span>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Step-by-Step Test Guide */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-muted-foreground">
              <div className="p-4 rounded-xl border border-border/40 bg-card/40 space-y-1.5">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  1. Setup LiveKit Keys
                </span>
                <p>Add your LiveKit Cloud URL, API Key, and Secret to <code>apps/backend/.env</code> and restart backend.</p>
              </div>

              <div className="p-4 rounded-xl border border-border/40 bg-card/40 space-y-1.5">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  2. Open 2–3 Browser Windows
                </span>
                <p>Open this page (<code>localhost:3000/arena</code>) in multiple browser tabs or an incognito window.</p>
              </div>

              <div className="p-4 rounded-xl border border-border/40 bg-card/40 space-y-1.5">
                <span className="font-semibold text-foreground flex items-center gap-1.5">
                  3. Verify Video & Audio
                </span>
                <p>Click "Join as User A" in Tab 1 and "Join as User B" in Tab 2. You will see both streams live!</p>
              </div>
            </div>
          </div>
        )}
      </main>

      {!connectionDetails && <Footer />}
    </div>
  );
}
