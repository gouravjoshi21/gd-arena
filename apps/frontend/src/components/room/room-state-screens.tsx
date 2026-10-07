import { AlertCircle, RefreshCw } from "lucide-react";

interface RoomLoadingScreenProps {
  roomId: string;
  guestName: string;
}

export function RoomLoadingScreen({ roomId, guestName }: RoomLoadingScreenProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#070d18] text-white p-4">
      <div className="flex flex-col items-center gap-3 text-center max-w-sm">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
        <h2 className="text-base sm:text-lg font-semibold">Connecting to Room {roomId}...</h2>
        <p className="text-xs text-white/60">
          Joining as <span className="font-mono text-violet-400">{guestName}</span>
        </p>
      </div>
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
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#070d18] text-white p-4">
      <div className="flex flex-col items-center gap-4 text-center max-w-md rounded-2xl border border-white/10 bg-[#0a1019] p-6 shadow-xl">
        <AlertCircle className="h-10 w-10 text-rose-400" />
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-semibold text-rose-300">Room Connection Error</h2>
          <p className="text-xs text-white/70">{errorMsg || "Unable to retrieve room credentials."}</p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-violet-600 transition cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry Connection
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="rounded-xl border border-white/10 px-4 py-2 text-xs sm:text-sm text-white/80 hover:bg-white/[0.08] transition cursor-pointer"
          >
            Exit to Home
          </button>
        </div>
      </div>
    </main>
  );
}
