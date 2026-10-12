import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Input } from "@/components/ui/input";
import { roomApi } from "@/lib/api";

export function JoinRoomPage() {
  const navigate = useNavigate();
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const [roomInput, setRoomInput] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [topic, setTopic] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [createError, setCreateError] = useState("");
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [isJoiningRoom, setIsJoiningRoom] = useState(false);

  useEffect(() => {
    const dialog = createDialogRef.current;
    if (!dialog) return;

    if (isCreateDialogOpen && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLInputElement>("#create-room-name")?.focus();
    } else if (!isCreateDialogOpen && dialog.open) {
      dialog.close();
    }
  }, [isCreateDialogOpen]);

  useEffect(() => {
    if (!isCreateDialogOpen) return;
    const dialog = createDialogRef.current;
    if (!dialog) return;

    const previousOverflow = document.body.style.overflow;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dialog.close();
        setIsCreateDialogOpen(false);
      }
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleEscape, true);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape, true);
    };
  }, [isCreateDialogOpen]);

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
        setErrorMessage(result.message || "Unable to join the room.");
        return;
      }

      navigate(`/waiting-room/${encodeURIComponent(result.data.room.code)}`, {
        state: {
          roomName: result.data.room.name,
          topic: result.data.room.topic,
          durationMinutes: result.data.room.duration,
          participantStatus: result.data.participant.status,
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
        setCreateError(result.message || "Unable to create the room.");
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
      <main className="flex flex-1 items-center justify-center overflow-hidden px-5 py-16 sm:px-6">
        <section className="w-full max-w-3xl text-center">
          <h1 className="text-xl font-semibold tracking-tight text-[#fafafa] sm:text-2xl">
            Join or Create a Group Discussion
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-xs leading-5 text-[#a1a1aa] sm:text-sm">
            Enter a room code to join an ongoing discussion or create your own
            room and start the conversation!
          </p>

          <form
            onSubmit={handleJoin}
            className="mx-auto mt-6 grid w-full max-w-[640px] grid-cols-1 gap-2.5 sm:grid-cols-[auto_auto_minmax(0,1fr)_auto]"
          >
            <Button
              type="button"
              onClick={handleCreate}
              className="h-10 gap-2 rounded-lg bg-[#f4f4f5] px-3.5 text-sm font-medium text-[#18181b] hover:bg-white"
            >
              Create a new Room
              <Plus aria-hidden="true" className="size-4" />
            </Button>
            <div
              aria-hidden="true"
              className="hidden h-10 w-px self-center bg-[#3f3f46] sm:block"
            />
            <Input
              aria-label="Room code or link"
              value={roomInput}
              onChange={(event) => {
                setRoomInput(event.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              placeholder="Enter Code or Link Here"
              className="h-10 rounded-lg border-[#3f3f46] bg-[#17161b] px-3.5 text-sm text-[#fafafa] placeholder:text-[#71717a]"
            />
            <Button
              type="submit"
              disabled={isJoiningRoom}
              className="h-10 rounded-lg bg-[#1c76ec] px-5 text-sm font-medium text-white hover:bg-[#176bd8]"
            >
              {isJoiningRoom ? "Joining..." : "Join now"}
            </Button>
          </form>
          {errorMessage && (
            <p role="alert" className="mt-3 text-sm text-red-400">
              {errorMessage}
            </p>
          )}
        </section>
      </main>
      <Footer />
      <dialog
        ref={createDialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-room-title"
        aria-describedby="create-room-description"
        onCancel={(event) => {
          event.preventDefault();
          createDialogRef.current?.close();
          setIsCreateDialogOpen(false);
        }}
        onClose={() => setIsCreateDialogOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setIsCreateDialogOpen(false);
          }
        }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(434px,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-[#3f3f46] bg-[#111014]/90 p-0 text-[#fafafa] shadow-2xl backdrop:bg-black/45 backdrop:backdrop-blur-[6px]"
      >
        <form onSubmit={handleCreateRoom} className="p-4 sm:p-3.5">
          <header className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 id="create-room-title" className="text-xl font-medium leading-7">
                Create a new room
              </h2>
              <p
                id="create-room-description"
                className="mt-0.5 text-[13px] leading-5 text-[#a1a1aa]"
              >
                Set up your room preferences and start a discussion
              </p>
            </div>
            <button
              type="button"
              aria-label="Close create room dialog"
              onClick={() => setIsCreateDialogOpen(false)}
              className="flex size-7 shrink-0 items-center justify-center rounded-md text-[#a1a1aa] hover:bg-white/[0.06] hover:text-white"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </header>

          <div className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="create-room-name" className="text-[13px] font-medium">
                Name
              </label>
              <Input
                id="create-room-name"
                autoFocus
                required
                value={roomName}
                onChange={(event) => setRoomName(event.target.value)}
                placeholder="Enter a room name"
                className="h-[34px] rounded-lg border-[#3f3f46] bg-[#1c1b20] px-2.5 text-[13px] text-[#fafafa] placeholder:text-[#8b8b95] focus-visible:border-[#1c76ec] focus-visible:ring-0"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="create-room-topic" className="text-[13px] font-medium">
                Topic
              </label>
              <Input
                id="create-room-topic"
                required
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                placeholder="Enter a topic"
                className="h-[34px] rounded-lg border-[#3f3f46] bg-[#1c1b20] px-2.5 text-[13px] text-[#fafafa] placeholder:text-[#8b8b95] focus-visible:border-[#1c76ec] focus-visible:ring-0"
              />
            </div>

            <fieldset>
              <legend className="mb-1 text-[13px] font-medium">Duration</legend>
              <div className="flex flex-wrap gap-2">
                {[10, 15, 30, 45, 60].map((minutes) => (
                  <button
                    key={minutes}
                    type="button"
                    aria-pressed={durationMinutes === minutes}
                    onClick={() => setDurationMinutes(minutes)}
                    className={`h-[34px] min-w-[63px] rounded-lg border px-2.5 text-[13px] transition-colors ${
                      durationMinutes === minutes
                        ? "border-[#1c76ec] bg-[#1c76ec]/10 text-[#fafafa]"
                        : "border-[#3f3f46] bg-[#1c1b20] text-[#a1a1aa] hover:text-white"
                    }`}
                  >
                    {minutes} min
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          {createError && (
            <p role="alert" className="mt-3 text-xs text-red-400">
              {createError}
            </p>
          )}

          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              onClick={() => setIsCreateDialogOpen(false)}
              className="h-[34px] rounded-lg bg-[#1c1b20] px-3 text-[13px] font-normal text-[#fafafa] hover:bg-[#29282e]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isCreatingRoom}
              className="h-[34px] rounded-lg bg-[#1c76ec] px-3 text-[13px] font-medium text-white hover:bg-[#176bd8]"
            >
              {isCreatingRoom ? "Creating..." : "Create Room"}
            </Button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
