import { useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { LogOut, Users, Sparkles, Trophy } from "lucide-react";

export function DashboardPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />

      <main className="flex-1 container mx-auto px-4 sm:px-6 lg:px-8 py-12 max-w-6xl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 pb-6 border-b border-border/50">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Arena Dashboard</h1>
            <p className="text-muted-foreground mt-1">
              Welcome back! Join a discussion room or start practicing.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={handleLogout}
            className="flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="size-4" />
            <span>Sign Out</span>
          </Button>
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
