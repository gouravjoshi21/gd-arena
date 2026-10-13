import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface RoomLoadingScreenProps {
  roomId: string;
  guestName: string;
}

export function RoomLoadingScreen({ roomId, guestName }: RoomLoadingScreenProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#0b0a0e] bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat text-white p-4">
      <Card className="max-w-sm rounded-2xl border-[#3f3f46] bg-[#17161b]/90 shadow-2xl backdrop-blur-md p-6">
        <CardContent className="flex flex-col items-center gap-3 text-center p-0">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
          <h2 className="text-base sm:text-lg font-semibold text-[#fafafa]">Connecting to Room {roomId}...</h2>
          <p className="text-xs text-[#a1a1aa]">
            Joining as <span className="font-mono text-violet-400">{guestName}</span>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}

interface RoomErrorScreenProps {
  errorMsg: string | null;
  onRetry: () => void;
  onLeave: () => void;
}

export function RoomErrorScreen({ errorMsg, onRetry, onLeave }: RoomErrorScreenProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#0b0a0e] bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat text-white p-4">
      <Card className="max-w-md rounded-2xl border-[#3f3f46] bg-[#17161b]/95 shadow-2xl backdrop-blur-md p-6">
        <CardContent className="flex flex-col items-center gap-4 text-center p-0">
          <AlertCircle className="h-10 w-10 text-rose-400" />
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-semibold text-rose-300">Room Connection Error</h2>
            <p className="text-xs text-[#a1a1aa]">{errorMsg || "Unable to retrieve room credentials."}</p>
          </div>
          <div className="flex gap-3 mt-2">
            <Button
              type="button"
              onClick={onRetry}
              className="gap-2 bg-[#1c76ec] text-white hover:bg-[#176bd8]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry Connection
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onLeave}
              className="border-[#3f3f46] bg-[#1c1b20] text-[#fafafa] hover:bg-[#28272e]"
            >
              Exit to Home
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
