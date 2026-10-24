import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Input } from "@/components/ui/input";
import { roomApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export function JoinRoomPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [roomInput, setRoomInput] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isJoiningRoom, setIsJoiningRoom] = useState(false);

  const handleJoin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = roomInput.trim();

    if (!input) {
      setErrorMessage("Enter a room code or link to continue.");
      return;
    }

    let roomId = input;
    try {
      const url = new URL(input);
      const roomMatch = url.pathname.match(/\/room\/([^/]+)/i);
      if (!roomMatch) {
        setErrorMessage("That link doesn't contain a GD Arena room.");
        return;
      }
      roomId = decodeURIComponent(roomMatch[1]);
    } catch {
      if (input.includes("/") || /\s/.test(input)) {
        setErrorMessage("Enter a room code or a valid GD Arena room link.");
        return;
      }
    }

    const accessToken = localStorage.getItem("accessToken");
    if (!accessToken) {
      setErrorMessage("Sign in before joining a room.");
      return;
    }

    setIsJoiningRoom(true);
    setErrorMessage("");
    try {
      const result = await roomApi.get(roomId, accessToken);
      if (!result.success || !result.data?.room) {
        if (
          result.message?.toLowerCase().includes("token") ||
          result.message?.toLowerCase().includes("unauthorized")
        ) {
          setErrorMessage("Your session has expired. Please sign in again.");
        } else {
          setErrorMessage(result.message || "Discussion room not found. Please check the code.");
        }
        return;
      }

      const roomData = result.data.room;

      if (roomData.approvalStatus === "PENDING") {
        setErrorMessage("This group discussion is pending administrator approval.");
        return;
      }

      if (roomData.approvalStatus === "REJECTED") {
        setErrorMessage(
          roomData.rejectionReason
            ? `This discussion was rejected by an administrator: ${roomData.rejectionReason}`
            : "This discussion was rejected by an administrator."
        );
        return;
      }

      if (roomData.status === "COMPLETED") {
        const isParticipant =
          Boolean(user && (user.id === roomData.hostId || (roomData.host?.id && user.id === roomData.host.id))) ||
          roomData.myParticipant?.status === "ACTIVE" ||
          roomData.myParticipant?.role === "HOST";

        if (isParticipant) {
          navigate(`/room/${encodeURIComponent(roomData.code)}/results`);
          return;
        }

        setErrorMessage("This group discussion has already completed and cannot be joined.");
        return;
      }

      if (roomData.status === "CANCELED") {
        setErrorMessage("This discussion room was canceled.");
        return;
      }

      const isHost =
        (user && (user.id === roomData.hostId || (roomData.host?.id && user.id === roomData.host.id))) ||
        roomData.myParticipant?.role === "HOST";

      if (isHost) {
        navigate(`/pre-join/${encodeURIComponent(roomData.code)}`, {
          state: {
            roomName: roomData.name,
            topic: roomData.topic,
            durationMinutes: roomData.duration,
            participantStatus: "ACTIVE",
            hostName: roomData.host?.name || user?.name || "Host",
            level: "Intermediate",
            isHost: true,
          },
        });
        return;
      }

      const myParticipant = roomData.myParticipant;

      if (myParticipant?.status === "REMOVED") {
        setErrorMessage("You were disqualified from this discussion room and cannot rejoin.");
        return;
      }

      if (myParticipant?.status === "REJECTED") {
        setErrorMessage("Your request to join this discussion was declined by the host.");
        return;
      }

      // If user has an existing PENDING request (host hasn't approved yet), send directly to waiting room
      if (myParticipant?.status === "PENDING") {
        navigate(`/waiting-room/${encodeURIComponent(roomData.code)}`, {
          state: {
            roomName: roomData.name,
            topic: roomData.topic,
            durationMinutes: roomData.duration,
            participantStatus: "PENDING",
            hostName: roomData.host?.name || "Host",
            level: "Intermediate",
            isHost: false,
          },
        });
        return;
      }

      // If host has already approved the user, take them to pre-join with ACTIVE status
      if (myParticipant?.status === "ACTIVE") {
        navigate(`/pre-join/${encodeURIComponent(roomData.code)}`, {
          state: {
            roomName: roomData.name,
            topic: roomData.topic,
            durationMinutes: roomData.duration,
            participantStatus: "ACTIVE",
            hostName: roomData.host?.name || "Host",
            level: "Intermediate",
            isHost: false,
          },
        });
        return;
      }

      // First time joining (or after leaving): navigate to pre-join without creating PENDING request yet
      navigate(`/pre-join/${encodeURIComponent(roomData.code)}`, {
        state: {
          roomName: roomData.name,
          topic: roomData.topic,
          durationMinutes: roomData.duration,
          participantStatus: undefined,
          hostName: roomData.host?.name || "Host",
          level: "Intermediate",
          isHost: false,
        },
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to join the room."
      );
    } finally {
      setIsJoiningRoom(false);
    }
  };

  const handleCreate = () => {
    navigate("/create-room");
  };


  return (
    <div className="flex min-h-screen flex-col bg-[#0b0a0e] bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat text-foreground">
      <Header />
      <main className="flex flex-1 items-center justify-center overflow-visible px-5 py-16 sm:px-6">
        <section className="w-full max-w-3xl text-center">
          <h1 className="text-xl font-semibold tracking-tight text-[#fafafa] sm:text-2xl">
            Join or Create a Group Discussion
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-xs leading-5 text-[#a1a1aa] sm:text-sm">
            Enter a room code to join an ongoing discussion or create your own
            room and start the conversation!
          </p>

          <div className="relative mx-auto mt-6 w-full max-w-[640px]">
            <form
              onSubmit={handleJoin}
              className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-[auto_auto_minmax(0,1fr)_auto]"
            >
              <Button
                type="button"
                onClick={handleCreate}
                variant="secondary"
                className="col-span-1 order-2 sm:order-1 h-10 gap-1.5 sm:gap-2 bg-[#f4f4f5] text-[#18181b] hover:bg-white font-medium text-xs sm:text-sm px-2.5 sm:px-4"
              >
                <span>Create a new Room</span>
                <Plus aria-hidden="true" className="size-4 shrink-0" />
              </Button>
              <div
                aria-hidden="true"
                className="hidden h-10 w-px self-center bg-[#3f3f46] sm:block sm:order-2"
              />
              <Input
                aria-label="Room code or link"
                value={roomInput}
                onChange={(event) => {
                  setRoomInput(event.target.value);
                  if (errorMessage) setErrorMessage("");
                }}
                placeholder="Enter Code or Link Here"
                className="col-span-2 sm:col-span-1 order-1 sm:order-3 h-10 border-[#3f3f46] bg-[#17161b] text-[#fafafa] placeholder:text-[#71717a] focus-visible:ring-1 focus-visible:ring-[#1c76ec] text-xs sm:text-sm"
              />
              <Button
                type="submit"
                disabled={isJoiningRoom}
                className="col-span-1 order-3 sm:order-4 h-10 bg-[#1c76ec] px-3 sm:px-5 font-medium text-white hover:bg-[#176bd8] text-xs sm:text-sm"
              >
                {isJoiningRoom ? "Joining..." : "Join now"}
              </Button>
            </form>

            {errorMessage && (
              <p
                role="alert"
                className="absolute top-full inset-x-0 mt-3 text-sm text-destructive animate-in fade-in duration-200"
              >
                {errorMessage}
                {errorMessage.toLowerCase().includes("sign in") && (
                  <Link
                    to="/login"
                    className="ml-2 font-medium text-white underline underline-offset-2 hover:text-[#1c76ec] transition-colors"
                  >
                    Sign in here
                  </Link>
                )}
              </p>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
