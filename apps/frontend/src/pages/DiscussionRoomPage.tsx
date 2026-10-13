import { useLocation, useNavigate, useParams } from "react-router-dom";
import { LiveKitRoom, RoomAudioRenderer } from "@livekit/components-react";
import {
  ActiveLiveRoom,
  RoomErrorScreen,
  RoomLoadingScreen,
  useRoomToken,
} from "@/components/room";

/**
 * Top-level Room Page Component.
 * Connects to LiveKit backend via useRoomToken and mounts the collaborative room session.
 */
export function DiscussionRoomPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { roomId } = useParams<{ roomId?: string }>();
  const routeState: unknown = location.state;
  let roomName: string | undefined;
  let topic: string | undefined;
  let durationSeconds: number | undefined;
  let hostName: string | undefined;

  if (typeof routeState === "object" && routeState !== null) {
    if ("roomName" in routeState && typeof routeState.roomName === "string") {
      roomName = routeState.roomName;
    }
    if ("topic" in routeState && typeof routeState.topic === "string") {
      topic = routeState.topic;
    }
    if ("hostName" in routeState && typeof routeState.hostName === "string") {
      hostName = routeState.hostName;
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

  const { activeRoomId, guestName, tokenData, isLoading, errorMsg, refetch } =
    useRoomToken(roomId);

  const handleLeave = () => {
    navigate("/");
  };

  // Loading state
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
      video={false}
      audio={false}
      onDisconnected={handleLeave}
      className="flex min-h-screen flex-col bg-[#0b0a0e] bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat text-white lg:grid lg:h-dvh lg:min-h-0 lg:grid-cols-1 lg:grid-rows-[auto_minmax(0,1fr)_auto]"
    >
      <RoomAudioRenderer />
      <ActiveLiveRoom
        roomId={activeRoomId}
        guestName={guestName}
        roomName={roomName}
        topic={topic}
        hostName={hostName}
        durationSeconds={durationSeconds}
        onLeave={handleLeave}
      />
    </LiveKitRoom>
  );
}
