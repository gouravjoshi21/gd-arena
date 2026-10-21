import { useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/lib/auth-context";
import { LogOut, Users, Sparkles, Trophy, Plus, ArrowRight, Video } from "lucide-react";

export function DashboardPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />

      <main className="flex-1 container mx-auto px-4 sm:px-6 lg:px-8 py-12 max-w-6xl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 pb-6 border-b border-border/50">
          <div className="flex items-center gap-4">
            <Avatar className="size-13 sm:size-15 rounded-full border-2 border-primary/25 shadow-md shrink-0">
              {user?.avatarUrl && (
                <AvatarImage src={user.avatarUrl} alt={user?.name || "User"} className="object-cover rounded-full" />
              )}
              <AvatarFallback className="bg-primary/10 text-primary text-lg sm:text-xl font-bold">
                {(user?.name || "U").slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Arena Dashboard</h1>
              <p className="text-muted-foreground text-sm mt-0.5">
                Welcome back{user?.name ? `, ${user.name}` : ""}! Join a discussion room or create your own session.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button
              onClick={() => navigate("/create-room")}
              className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white flex items-center gap-2 cursor-pointer shadow-md"
            >
              <Plus className="size-4" />
              <span>Create Room</span>
            </Button>
            <Button
              variant="outline"
              onClick={handleLogout}
              className="flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="size-4" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>

        {/* Quick Launch Action Banner */}
        <div className="mb-8 p-6 rounded-2xl border border-violet-500/20 bg-gradient-to-r from-violet-950/40 via-indigo-950/30 to-[#14131a] backdrop-blur-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <Video className="size-5 text-violet-400" />
              <span>Host your own Group Discussion</span>
            </h2>
            <p className="text-sm text-zinc-400 max-w-xl">
              Set custom topics, invite peers with an 8-character code, control participant queues, and get live AI evaluation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <Button
              onClick={() => navigate("/create-room")}
              className="w-full sm:w-auto bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-semibold hover:from-violet-500 hover:to-indigo-500 shadow-lg cursor-pointer gap-2"
            >
              <span>Create Discussion Room</span>
              <ArrowRight className="size-4" />
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate("/join-room")}
              className="w-full sm:w-auto border-white/10 hover:bg-white/10 text-zinc-300 hover:text-white cursor-pointer"
            >
              Join with Code
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-border/60 hover:border-primary/50 transition-all">
            <CardHeader>
              <Users className="size-8 text-primary mb-2" />
              <CardTitle>Active Rooms</CardTitle>
              <CardDescription>Join ongoing group discussions</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">12</p>
              <p className="text-xs text-muted-foreground mt-1">Rooms active right now</p>
            </CardContent>
          </Card>

          <Card className="border-border/60 hover:border-primary/50 transition-all">
            <CardHeader>
              <Sparkles className="size-8 text-primary mb-2" />
              <CardTitle>AI Evaluations</CardTitle>
              <CardDescription>Recent performance analysis</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">8.4 / 10</p>
              <p className="text-xs text-muted-foreground mt-1">Average communication score</p>
            </CardContent>
          </Card>

          <Card className="border-border/60 hover:border-primary/50 transition-all">
            <CardHeader>
              <Trophy className="size-8 text-primary mb-2" />
              <CardTitle>Arena Rank</CardTitle>
              <CardDescription>Competitive standing</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">Top 5%</p>
              <p className="text-xs text-muted-foreground mt-1">Based on vocabulary & relevance</p>
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}
