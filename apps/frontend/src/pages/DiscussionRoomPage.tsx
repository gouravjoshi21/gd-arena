import { useEffect, useState } from "react";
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

/**
 * Top-level Room Page Component.
 * Connects to LiveKit backend via useRoomToken and mounts the collaborative room session.
 */
export function DiscussionRoomPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { roomId } = useParams<{ roomId?: string }>();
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
      durationSeconds = routeState.durationMinutes * 60;
    }
  }

  const [remoteRoom, setRemoteRoom] = useState<RoomDetails | null>(null);
  const [isVerifyingAccess, setIsVerifyingAccess] = useState(true);
  const [accessDeniedMessage, setAccessDeniedMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!roomId) return;
    const token = localStorage.getItem("accessToken");
    if (!token) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`, { replace: true });
      return;
    }

    let isSubscribed = true;

    roomApi
      .get(roomId, token)
      .then((res) => {
        if (!isSubscribed) return;

        if (!res.success || !res.data?.room) {
          setAccessDeniedMessage(res.message || "Discussion room not found.");
          setIsVerifyingAccess(false);
          return;
        }

        const room = res.data.room;
        setRemoteRoom(room);

        const isUserHost = Boolean(user && user.id === room.hostId);
        const myParticipant = room.myParticipant;

        if (isUserHost) {
          // Host is always approved to enter
          setIsVerifyingAccess(false);
          return;
        }

        // Non-host: strictly verify approval
        if (!myParticipant) {
          // User opened URL directly without joining. Redirect to pre-join to request approval.
          navigate(`/pre-join/${encodeURIComponent(roomId)}`, { replace: true });
          return;
        }

        if (myParticipant.status === "PENDING") {
          // User is pending host approval. Must be in waiting room.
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
          // Approved participant
          setIsVerifyingAccess(false);
          return;
        }

        // Fallback: send to pre-join
        navigate(`/pre-join/${encodeURIComponent(roomId)}`, { replace: true });
      })
      .catch((err) => {
        if (!isSubscribed) return;
        setAccessDeniedMessage(err instanceof Error ? err.message : "Error verifying room access.");
        setIsVerifyingAccess(false);
      });

    return () => {
      isSubscribed = false;
    };
  }, [
    roomId,
    user,
    navigate,
    location.pathname,
    cameraEnabledState,
    microphoneEnabledState,
  ]);

  const activeTopic = topic || remoteRoom?.topic || "Discussion Topic";
  const activeHostName = hostName || remoteRoom?.host?.name || "Host";
  const activeDurationSeconds =
    durationSeconds || (remoteRoom?.duration ? remoteRoom.duration * 60 : 1800);
  const isHost =
    isHostState ??
    ((user && remoteRoom && user.id === remoteRoom.hostId) ||
      (user?.name && activeHostName === user.name));

  const preferredUsername = user?.name || (isHost ? activeHostName : undefined);
  const { activeRoomId, guestName, tokenData, isLoading, errorMsg, refetch } =
    useRoomToken(roomId, preferredUsername);

  const handleLeave = () => {
    navigate("/");
  };

  // Verifying participant access
  if (isVerifyingAccess) {
    return <RoomLoadingScreen roomId={activeRoomId} guestName={user?.name || "Participant"} />;
  }

  // Access denied screen (unapproved / declined)
  if (accessDeniedMessage) {
    return (
      <RoomErrorScreen
        errorMsg={accessDeniedMessage}
        onRetry={() => window.location.reload()}
        onLeave={() => navigate("/join-room")}
      />
    );
  }

  // Loading LiveKit token state
  if (isLoading) {
    return <RoomLoadingScreen roomId={activeRoomId} guestName={guestName} />;
  }

  // Error state with retry
  if (errorMsg || !tokenData) {
    return (
      <RoomErrorScreen
        errorMsg={errorMsg}
        onRetry={refetch}
        onLeave={handleLeave}
      />
    );
  }

  // Connected LiveKit Room
  return (
    <LiveKitRoom
      serverUrl={tokenData.url}
      token={tokenData.token}
      connect={true}
      video={Boolean(cameraEnabledState)}
      audio={Boolean(microphoneEnabledState)}
      onDisconnected={handleLeave}
      className="flex min-h-screen w-full min-w-0 flex-col bg-[#0b0a0e] bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat text-white lg:h-dvh lg:min-h-0 lg:overflow-hidden"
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
        hostName={activeHostName}
        durationSeconds={activeDurationSeconds}
        isHost={Boolean(isHost)}
        initialStatus={remoteRoom?.status === "ACTIVE" ? "In Progress" : "Waiting"}
        initialStartedAt={remoteRoom?.startedAt ? new Date(remoteRoom.startedAt).getTime() : undefined}
        onLeave={handleLeave}
      />
    </LiveKitRoom>
  );
}
