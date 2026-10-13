import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

interface RoomNotesModalProps {
  isOpen: boolean;
  roomId: string;
  onClose: () => void;
}

export function RoomNotesModal({ isOpen, roomId, onClose }: RoomNotesModalProps) {
  const [notesDraft, setNotesDraft] = useState("");

  useEffect(() => {
    if (isOpen && typeof window !== "undefined") {
      setNotesDraft(window.localStorage.getItem(`gd-notes-${roomId}`) ?? "");
    }
  }, [isOpen, roomId]);

  const handleSave = () => {
    window.localStorage.setItem(`gd-notes-${roomId}`, notesDraft);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md bg-[#16151a] border-white/10 text-[#fafafa] rounded-2xl shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg font-bold text-white tracking-tight">
            Discussion Notes ({roomId})
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm text-zinc-400">
            Take notes during your group discussion. Notes are saved to your browser session.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          <Textarea
            aria-label="Discussion notes"
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            placeholder="Type your notes, observations, or key debate points here..."
            className="min-h-44 resize-y bg-[#111014] border-white/10 text-[#fafafa] placeholder:text-zinc-500 rounded-xl focus-visible:border-indigo-500 focus-visible:ring-0 text-xs sm:text-sm"
          />
        </div>

        <DialogFooter className="flex gap-2.5 sm:justify-end pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="border-white/10 bg-[#24232a] text-zinc-300 hover:text-white hover:bg-[#2e2d36] rounded-xl shadow-none text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            className="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-none text-xs"
          >
            Save Notes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
