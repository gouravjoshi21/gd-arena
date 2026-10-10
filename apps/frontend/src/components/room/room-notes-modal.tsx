import { useState } from "react";

interface RoomNotesModalProps {
  isOpen: boolean;
  roomId: string;
  onClose: () => void;
}

export function RoomNotesModal({ isOpen, roomId, onClose }: RoomNotesModalProps) {
  const [notesDraft, setNotesDraft] = useState(() => {
    if (typeof window === "undefined") return "";
    return window.localStorage.getItem(`gd-notes-${roomId}`) ?? "";
  });

  if (!isOpen) return null;

  const handleSave = () => {
    window.localStorage.setItem(`gd-notes-${roomId}`, notesDraft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="discussion-notes-title"
        className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0a1019] p-5 shadow-2xl"
      >
        <h2 id="discussion-notes-title" className="mb-3 text-base font-semibold text-white">
          Discussion Notes ({roomId})
        </h2>
        <textarea
          aria-label="Discussion notes"
          value={notesDraft}
          onChange={(e) => setNotesDraft(e.target.value)}
          placeholder="Take notes during your group discussion..."
          className="min-h-36 w-full resize-y rounded-xl border border-white/10 bg-[#070d18] p-3 text-sm text-white outline-none focus:border-violet-400 placeholder:text-white/40"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 px-3 py-2 text-sm text-white/80 hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-lg bg-violet-700 hover:bg-violet-600 px-3 py-2 text-sm font-medium text-white transition-colors cursor-pointer"
          >
            Save Notes
          </button>
        </div>
      </section>
    </div>
  );
}
