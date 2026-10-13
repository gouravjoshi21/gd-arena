import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { useAuth } from "@/lib/auth-context";

export function HomePage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex flex-col flex-1 min-h-screen bg-background text-foreground">
      {/* Background Gradients */}
      <div className="absolute inset-0 -z-10 h-full w-full bg-background bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))]"></div>

      <Header />

      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-1000 max-w-4xl mx-auto">
          {/* Badge */}
          <Badge variant="secondary" className="px-2.5 py-0.5 mx-auto">
            <Sparkles className="h-3 w-3 mr-1 text-primary" />
            <span>Welcome to GD Arena</span>
          </Badge>

          {/* Typography */}
          <div className="space-y-4">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/60">
              The Next Generation
              <br className="hidden sm:inline" />
              Group Discussion
            </h1>
            <p className="max-w-[42rem] mx-auto leading-normal text-muted-foreground sm:text-xl sm:leading-8">
              Practice Group Discussions with real participants, get AI-powered transcription and evaluation, and sharpen your communication skills. Dive into the arena.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link to="/join-room" className="w-full sm:w-auto">
              <Button size="lg" className="rounded-full w-full sm:w-auto font-semibold gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/20">
                <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                Join Room <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            {isAuthenticated ? (
              <Link to="/dashboard" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="rounded-full w-full sm:w-auto font-semibold">
                  Go to Dashboard
                </Button>
              </Link>
            ) : (
              <Link to="/signup" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="rounded-full w-full sm:w-auto font-semibold">
                  Get Started
                </Button>
              </Link>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
