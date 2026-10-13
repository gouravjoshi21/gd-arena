import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { roomApi } from "@/lib/api";

export function JoinRoomPage() {
  const navigate = useNavigate();
  const [roomInput, setRoomInput] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [topic, setTopic] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [createError, setCreateError] = useState("");
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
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
      const result = await roomApi.join(roomId, accessToken);
      if (!result.success || !result.data?.room) {
        if (
          result.message?.toLowerCase().includes("token") ||
          result.message?.toLowerCase().includes("unauthorized")
        ) {
          setErrorMessage("Your session has expired. Please sign in again.");
        } else {
          setErrorMessage(result.message || "Unable to join the room.");
        }
        return;
      }

      const roomData = result.data.room as unknown as { host?: { name?: string } };
      navigate(`/pre-join/${encodeURIComponent(result.data.room.code)}`, {
        state: {
          roomName: result.data.room.name,
          topic: result.data.room.topic,
          durationMinutes: result.data.room.duration,
          participantStatus: result.data.participant.status,
          hostName: roomData.host?.name || "John",
          level: "Intermediate",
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
    setCreateError("");
    setIsCreateDialogOpen(true);
  };

  const handleCreateRoom = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedRoomName = roomName.trim();
    const trimmedTopic = topic.trim();

    if (!trimmedRoomName || !trimmedTopic) {
      setCreateError("Enter a room name and topic to continue.");
      return;
    }

    const accessToken = localStorage.getItem("accessToken");
    if (!accessToken) {
      setCreateError("Sign in before creating a room.");
      return;
    }

    setIsCreatingRoom(true);
    setCreateError("");
    try {
      const result = await roomApi.create(
        {
          name: trimmedRoomName,
          topic: trimmedTopic,
          duration: durationMinutes,
        },
        accessToken
      );
      if (!result.success || !result.data?.room) {
        if (
          result.message?.toLowerCase().includes("token") ||
          result.message?.toLowerCase().includes("unauthorized")
        ) {
          setCreateError("Your session has expired. Please sign in again.");
        } else {
          setCreateError(result.message || "Unable to create the room.");
        }
        return;
      }

      setErrorMessage("");
      setIsCreateDialogOpen(false);
      navigate(`/room/${encodeURIComponent(result.data.room.code)}`, {
        state: {
          roomName: result.data.room.name,
          topic: result.data.room.topic,
          durationMinutes: result.data.room.duration,
        },
      });
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : "Unable to create the room."
      );
    } finally {
      setIsCreatingRoom(false);
    }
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

      {/* shadcn Dialog Component */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="sm:max-w-[430px] bg-[#111014] border-[#3f3f46] text-[#fafafa]">
          <form onSubmit={handleCreateRoom} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-xl font-medium text-white">
                Create a new room
              </DialogTitle>
              <DialogDescription className="text-xs text-[#a1a1aa]">
                Set up your room preferences and start a discussion
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-1">
              <div className="space-y-1.5">
                <Label htmlFor="create-room-name" className="text-xs font-medium text-zinc-300">
                  Name
                </Label>
                <Input
                  id="create-room-name"
                  autoFocus
                  required
                  value={roomName}
                  onChange={(event) => setRoomName(event.target.value)}
                  placeholder="Enter a room name"
                  className="h-9 border-[#3f3f46] bg-[#1c1b20] text-xs text-[#fafafa] placeholder:text-[#8b8b95] focus-visible:border-[#1c76ec] focus-visible:ring-0"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-room-topic" className="text-xs font-medium text-zinc-300">
                  Topic
                </Label>
                <Input
                  id="create-room-topic"
                  required
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  placeholder="Enter a topic"
                  className="h-9 border-[#3f3f46] bg-[#1c1b20] text-xs text-[#fafafa] placeholder:text-[#8b8b95] focus-visible:border-[#1c76ec] focus-visible:ring-0"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-zinc-300">Duration</Label>
                <div className="flex flex-wrap gap-2">
                  {[10, 15, 30, 45, 60].map((minutes) => (
                    <Button
                      key={minutes}
                      type="button"
                      variant={durationMinutes === minutes ? "default" : "outline"}
                      size="sm"
                      onClick={() => setDurationMinutes(minutes)}
                      className={`h-8 min-w-[60px] text-xs transition-colors ${
                        durationMinutes === minutes
                          ? "bg-[#1c76ec] text-white hover:bg-[#176bd8]"
                          : "border-[#3f3f46] bg-[#1c1b20] text-[#a1a1aa] hover:text-white hover:bg-[#27262f]"
                      }`}
                    >
                      {minutes} min
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            {createError && (
              <p role="alert" className="text-xs text-destructive">
                {createError}
              </p>
            )}

            <DialogFooter className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreateDialogOpen(false)}
                className="border-[#3f3f46] bg-[#1c1b20] text-[#fafafa] hover:bg-[#29282e]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isCreatingRoom}
                className="bg-[#1c76ec] text-white hover:bg-[#176bd8]"
              >
                {isCreatingRoom ? "Creating..." : "Create Room"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
