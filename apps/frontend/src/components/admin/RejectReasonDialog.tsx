import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AlertCircle } from "lucide-react";
import type { AdminRoom } from "@/lib/api";

interface RejectReasonDialogProps {
  room: AdminRoom | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmReject: (code: string, reason: string) => Promise<void>;
}

export function RejectReasonDialog({
  room,
  open,
  onOpenChange,
  onConfirmReject,
}: RejectReasonDialogProps) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  if (!room) return null;

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await onConfirmReject(room.code, reason.trim() || "Rejected by administrator");
      setReason("");
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-rose-500 font-semibold mb-1">
            <AlertCircle className="h-5 w-5" />
            <span>Reject Discussion Room</span>
          </div>
          <DialogTitle className="text-lg">
            Reject &quot;{room.name}&quot;?
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            The host and participants will be informed that this discussion room was not approved.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <Label htmlFor="rejection-reason" className="text-xs font-medium">
            Reason for Rejection (Optional)
          </Label>
          <Textarea
            id="rejection-reason"
            placeholder="e.g. Inappropriate topic guidelines, duplicate room, insufficient duration..."
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="text-sm"
          />
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? "Rejecting..." : "Confirm Rejection"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
