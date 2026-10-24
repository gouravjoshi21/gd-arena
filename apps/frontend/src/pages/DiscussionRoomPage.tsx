import { useEffect, useState, useCallback, useRef } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { LiveKitRoom, RoomAudioRenderer } from "@livekit/components-react";
import {
  ActiveLiveRoom,
  RoomErrorScreen,
  RoomLoadingScreen,
  useRoomToken,
} from "@/components/room";
import { useAuth } from "@/lib/auth-context";
import { roomApi, type RoomDetails } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Copy, Check, RefreshCw, ArrowLeft } from "lucide-react";

/**
 * Screen displayed when a GD room has been created but is awaiting admin approval.
 * Polls the room status in the background and auto-enters once approved.
 */
function RoomPendingApprovalScreen({
  room,
  roomId,
  isHost,
  onRefresh,
  onLeave,
  isChecking,
}: {
  room: RoomDetails | null;
  roomId: string;
  isHost: boolean;
  onRefresh: () => void;
  onLeave: () => void;
  isChecking: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#0b0a0e] bg-[radial-gradient(ellipse_60%_50%_at_50%_20%,rgba(120,53,15,0.18),transparent_80%)] p-4 text-white">
      <div className="w-full max-w-md space-y-6 text-center">
        {/* Animated Badge & Icon */}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 shadow-lg shadow-amber-500/10">
          <Clock className="h-8 w-8 animate-pulse" />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-center gap-2">
            <Badge variant="outline" className="border-amber-500/40 text-amber-400 bg-amber-500/10 px-3 py-1 text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-ping mr-1.5" />
              Awaiting Admin Approval
            </Badge>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            {isHost ? "Discussion Room Submitted" : "Room Pending Review"}
          </h2>
          <p className="text-sm text-neutral-400 max-w-sm mx-auto">
            {isHost
              ? "Your discussion room was created and submitted to an administrator. Once approved, you can enter and begin the session."
              : "This discussion room is pending administrator approval before participants can enter."}
          </p>
        </div>

        {/* Room Details Summary Card */}
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-left space-y-3 backdrop-blur-sm">
          <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
            <span className="text-xs text-neutral-400">Room Code</span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                {roomId}
              </span>
              <button
                onClick={handleCopyCode}
                className="text-neutral-400 hover:text-white transition-colors p-1"
                title="Copy Room Code"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <div>
            <span className="text-[11px] uppercase tracking-wider font-semibold text-neutral-500 block">
              Topic
            </span>
            <p className="text-sm font-medium text-white line-clamp-2 mt-0.5">
              {room?.topic || "General Discussion"}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/5 text-xs">
            <div>
              <span className="text-neutral-500 block">Duration</span>
              <span className="font-semibold text-neutral-200">{room?.duration || 30} minutes</span>
            </div>
            <div>
              <span className="text-neutral-500 block">Host</span>
              <span className="font-semibold text-neutral-200 truncate block">
                {room?.host?.name || "Host"}
              </span>
            </div>
          </div>
        </div>

        {/* Real-time Status Indicator */}
        <div className="flex items-center justify-center gap-2 text-xs text-neutral-400">
          <RefreshCw className={`h-3.5 w-3.5 text-amber-400 ${isChecking ? "animate-spin" : ""}`} />
          <span>Checking for admin approval in real-time...</span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={onLeave}
            className="text-neutral-400 hover:text-white gap-1.5 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Leave Room
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isChecking}
            className="border-white/10 hover:bg-white/10 text-xs gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isChecking ? "animate-spin" : ""}`} />
            Check Now
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Top-level Room Page Component.
 * Connects to LiveKit backend via useRoomToken and mounts the collaborative room session.
 */
export function DiscussionRoomPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { roomId = "" } = useParams<{ roomId?: string }>();
  const { user } = useAuth();
  const routeState: unknown = location.state;

  let topic: string | undefined;
  let durationSeconds: number | undefined;
  let hostName: string | undefined;
  let isHostState: boolean | undefined;
  let cameraEnabledState: boolean | undefined;
  let microphoneEnabledState: boolean | undefined;

  if (typeof routeState === "object" && routeState !== null) {
    if ("topic" in routeState && typeof routeState.topic === "string") {
      topic = routeState.topic;
    }
    if ("hostName" in routeState && typeof routeState.hostName === "string") {
      hostName = routeState.hostName;
    }
    if ("isHost" in routeState && typeof routeState.isHost === "boolean") {
      isHostState = routeState.isHost;
    }
    if ("cameraEnabled" in routeState && typeof routeState.cameraEnabled === "boolean") {
      cameraEnabledState = routeState.cameraEnabled;
    }
    if ("microphoneEnabled" in routeState && typeof routeState.microphoneEnabled === "boolean") {
      microphoneEnabledState = routeState.microphoneEnabled;
    }
    if (
      "durationMinutes" in routeState &&
      typeof routeState.durationMinutes === "number" &&
      Number.isFinite(routeState.durationMinutes) &&
      routeState.durationMinutes > 0
    ) {
      durationSeconds = Math.round(routeState.durationMinutes * 60);
    }
  }

  const [remoteRoom, setRemoteRoom] = useState<RoomDetails | null>(null);
  const [isVerifyingAccess, setIsVerifyingAccess] = useState(true);
  const [isPendingApproval, setIsPendingApproval] = useState(false);
  const [isCheckingApproval, setIsCheckingApproval] = useState(false);
  const [accessDeniedMessage, setAccessDeniedMessage] = useState<string | null>(null);

  const checkRoomAccess = useCallback(async () => {
    if (!roomId) return;
    const token = localStorage.getItem("accessToken");
    if (!token) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`, { replace: true });
      return;
    }

    try {
      setIsCheckingApproval(true);
      const res = await roomApi.get(roomId, token);
      if (!res.success || !res.data?.room) {
        setAccessDeniedMessage(res.message || "Discussion room not found.");
        setIsVerifyingAccess(false);
        setIsPendingApproval(false);
        return;
      }

      const room = res.data.room;
      setRemoteRoom(room);

      // Check if room is pending admin approval
      if (room.approvalStatus === "PENDING") {
        setIsPendingApproval(true);
        setIsVerifyingAccess(false);
        return;
      }

      if (room.approvalStatus === "REJECTED") {
        setAccessDeniedMessage(
          room.rejectionReason
            ? `This discussion room was rejected by an administrator: ${room.rejectionReason}`
            : "This discussion room was rejected by an administrator."
        );
        setIsVerifyingAccess(false);
        setIsPendingApproval(false);
        return;
      }

      // Check if room is already completed: redirect straight to results
      if (room.status === "COMPLETED") {
        navigate(`/room/${encodeURIComponent(roomId)}/results`, { replace: true });
        return;
      }

      // Room is APPROVED:
      setIsPendingApproval(false);

      const isUserHost = Boolean(
        user &&
          (user.id === room.hostId ||
            (room.host?.id && user.id === room.host.id) ||
            room.myParticipant?.role === "HOST")
      );
      const myParticipant = room.myParticipant;

      if (isUserHost) {
        // Host is approved to enter once room is approved
        setIsVerifyingAccess(false);
        return;
      }

      // Non-host: strictly verify approval
      if (!myParticipant) {
        navigate(`/pre-join/${encodeURIComponent(roomId)}`, {
          replace: true,
          state: {
            roomName: room.name,
            topic: room.topic,
            durationMinutes: room.duration,
            participantStatus: undefined,
            hostName: room.host?.name || "Host",
            level: "Intermediate",
            isHost: false,
          },
        });
        return;
      }

      if (myParticipant.status === "PENDING") {
        navigate(`/waiting-room/${encodeURIComponent(roomId)}`, {
          replace: true,
          state: {
            roomName: room.name,
            topic: room.topic,
            durationMinutes: room.duration,
            participantStatus: "PENDING",
            hostName: room.host?.name,
            cameraEnabled: cameraEnabledState,
            microphoneEnabled: microphoneEnabledState,
          },
        });
        return;
      }

      if (myParticipant.status === "REJECTED") {
        setAccessDeniedMessage("Your request to join this discussion room was declined by the host.");
        setIsVerifyingAccess(false);
        return;
      }

      if (myParticipant.status === "REMOVED") {
        setAccessDeniedMessage("You were disqualified from this discussion room and cannot rejoin.");
        setIsVerifyingAccess(false);
        return;
      }

      if (myParticipant.status === "ACTIVE") {
        setIsVerifyingAccess(false);
        return;
      }

      navigate(`/pre-join/${encodeURIComponent(roomId)}`, {
        replace: true,
        state: {
          roomName: room.name,
          topic: room.topic,
          durationMinutes: room.duration,
          participantStatus: myParticipant.status,
          hostName: room.host?.name || "Host",
          level: "Intermediate",
          isHost: false,
        },
      });
    } catch (err) {
      setAccessDeniedMessage(err instanceof Error ? err.message : "Error verifying room access.");
      setIsVerifyingAccess(false);
      setIsPendingApproval(false);
    } finally {
      setIsCheckingApproval(false);
    }
  }, [roomId, user, navigate, location.pathname, cameraEnabledState, microphoneEnabledState]);

  useEffect(() => {
    checkRoomAccess();
  }, [checkRoomAccess]);

  // Polling while waiting for admin approval
  useEffect(() => {
    if (!isPendingApproval || !roomId) return;
    const interval = setInterval(() => {
      checkRoomAccess();
    }, 3000);

    return () => clearInterval(interval);
  }, [isPendingApproval, roomId, checkRoomAccess]);

  const activeTopic = topic || remoteRoom?.topic || "Discussion Topic";
  const activeHostName = hostName || remoteRoom?.host?.name || "Host";
  const activeDurationSeconds =
    durationSeconds ||
    (remoteRoom?.duration
      ? Math.round(remoteRoom.duration * 60)
      : 5 * 60);
  const isHost = remoteRoom
    ? Boolean(
        user &&
          (user.id === remoteRoom.hostId ||
            (remoteRoom.host?.id && user.id === remoteRoom.host.id) ||
            remoteRoom.myParticipant?.role === "HOST")
      )
    : Boolean(isHostState);

  const preferredUsername = user?.name || (isHost ? activeHostName : undefined);

  // Acquire LiveKit room token only when approved and ready
  const isTokenFetchEnabled = !isVerifyingAccess && !isPendingApproval && !accessDeniedMessage;
  const { activeRoomId, guestName, tokenData, isLoading, errorMsg, refetch } =
    useRoomToken(roomId, preferredUsername, isTokenFetchEnabled);

  const isNavigatingToResultsRef = useRef(false);

  const handleLeave = () => {
    if (isNavigatingToResultsRef.current) return;
    navigate("/");
  };

  // Poll room status while in room: if room becomes COMPLETED (by host, timer, or auto-cleanup), auto-redirect
  useEffect(() => {
    if (!roomId || isVerifyingAccess || isPendingApproval || accessDeniedMessage) return;

    const interval = setInterval(async () => {
      try {
        const token = localStorage.getItem("accessToken");
        if (!token) return;
        const res = await roomApi.get(roomId, token);
        if (res.success && res.data?.room?.status === "COMPLETED") {
          isNavigatingToResultsRef.current = true;
          navigate(`/room/${encodeURIComponent(roomId)}/results`, { replace: true });
        }
      } catch {}
    }, 4000);

    return () => clearInterval(interval);
  }, [roomId, isVerifyingAccess, isPendingApproval, accessDeniedMessage, navigate]);

  // 1. Verifying access initial state
  if (isVerifyingAccess) {
    return <RoomLoadingScreen roomId={roomId} guestName={user?.name || "Participant"} />;
  }

  // 2. Pending Admin Approval state
  if (isPendingApproval) {
    return (
      <RoomPendingApprovalScreen
        room={remoteRoom}
        roomId={roomId}
        isHost={Boolean(isHost)}
        onRefresh={checkRoomAccess}
        onLeave={() => navigate("/join-room")}
        isChecking={isCheckingApproval}
      />
    );
  }

  // 3. Access denied state
  if (accessDeniedMessage) {
    return (
      <RoomErrorScreen
        errorMsg={accessDeniedMessage}
        onRetry={() => {
          setAccessDeniedMessage(null);
          setIsVerifyingAccess(true);
          checkRoomAccess();
        }}
        onLeave={() => navigate("/join-room")}
      />
    );
  }

  // 4. Loading LiveKit token state
  if (isLoading) {
    return <RoomLoadingScreen roomId={activeRoomId} guestName={guestName} />;
  }

  // 5. Error acquiring LiveKit token
  if (errorMsg || !tokenData) {
    return (
      <RoomErrorScreen
        errorMsg={errorMsg}
        onRetry={() => {
          checkRoomAccess();
          refetch();
        }}
        onLeave={handleLeave}
      />
    );
  }

  // 6. Connected LiveKit Room
  return (
    <LiveKitRoom
      serverUrl={tokenData.url}
      token={tokenData.token}
      connect={true}
      video={Boolean(cameraEnabledState)}
      audio={Boolean(microphoneEnabledState)}
      onDisconnected={handleLeave}
      className="flex h-dvh max-h-dvh w-full min-w-0 flex-col bg-[#0b0a0e] bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat text-white overflow-hidden"
    >
      <RoomAudioRenderer />
      <ActiveLiveRoom
        roomId={activeRoomId}
        participantId={
          remoteRoom?.myParticipant?.id
            ? String(remoteRoom.myParticipant.id)
            : (user?.id ? String(user.id) : undefined)
        }
        guestName={guestName}
        topic={activeTopic}
        topicDescription={remoteRoom?.description || undefined}
        hostName={activeHostName}
        durationSeconds={activeDurationSeconds}
        isHost={Boolean(isHost)}
        initialStatus={remoteRoom?.status === "ACTIVE" ? "In Progress" : "Waiting"}
        initialStartedAt={remoteRoom?.startedAt ? new Date(remoteRoom.startedAt).getTime() : undefined}
        onLeave={handleLeave}
        onNavigatingToResults={() => {
          isNavigatingToResultsRef.current = true;
        }}
      />
    </LiveKitRoom>
  );
}
