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
      <DialogContent className="sm:max-w-md bg-[#17161b] border-[#3f3f46] text-[#fafafa]">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-white">
            Discussion Notes ({roomId})
          </DialogTitle>
          <DialogDescription className="text-xs text-[#a1a1aa]">
            Take notes during your group discussion. Notes are saved to your browser session.
          </DialogDescription>
        </DialogHeader>

        <div className="py-2">
          <Textarea
            aria-label="Discussion notes"
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            placeholder="Type your notes, observations, or key debate points here..."
            className="min-h-40 resize-y bg-[#111014] border-[#3f3f46] text-[#fafafa] placeholder:text-[#71717a] focus-visible:border-[#1c76ec] focus-visible:ring-0"
          />
        </div>

        <DialogFooter className="flex gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="border-[#3f3f46] bg-[#1c1b20] text-[#a1a1aa] hover:text-white hover:bg-[#25242c]"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            className="bg-[#1c76ec] hover:bg-[#176bd8] text-white"
          >
            Save Notes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
