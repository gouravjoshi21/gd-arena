import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Radio,
  RefreshCw,
  Copy,
  Check,
  MoreHorizontalIcon,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Trash2,
  Eye,
  ExternalLink,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { adminApi, type AdminRoom } from "@/lib/api";

interface AdminRoomsTabProps {
  token?: string;
  initialApprovalFilter?: "ALL" | "PENDING" | "APPROVED" | "REJECTED";
  onSelectRoom: (room: AdminRoom) => void;
  onApproveRoom: (code: string) => Promise<void>;
  onRejectRoom: (room: AdminRoom) => void;
  onMonitorLive?: (room: AdminRoom) => void;
}

export function AdminRoomsTab({
  token,
  initialApprovalFilter = "ALL",
  onSelectRoom,
  onApproveRoom,
  onRejectRoom,
  onMonitorLive,
}: AdminRoomsTabProps) {
  const [rooms, setRooms] = useState<AdminRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "ACTIVE" | "COMPLETED" | "REJECTED">(
    initialApprovalFilter === "PENDING" ? "PENDING" : "ALL"
  );
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [approvingCode, setApprovingCode] = useState<string | null>(null);
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [batchActionLoading, setBatchActionLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [roomToDelete, setRoomToDelete] = useState<AdminRoom | null>(null);
  const [isBatchDeleting, setIsBatchDeleting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const toggleSelectAll = () => {
    if (selectedCodes.length === rooms.length) {
      setSelectedCodes([]);
    } else {
      setSelectedCodes(rooms.map((r) => r.code));
    }
  };

  const toggleSelectOne = (code: string) => {
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleBatchApprove = async () => {
    if (selectedCodes.length === 0 || !token) return;
    setBatchActionLoading(true);
    try {
      await Promise.all(
        selectedCodes.map((code) =>
          adminApi.reviewApproval(code, { action: "APPROVE" }, token)
        )
      );
      setSelectedCodes([]);
      fetchRooms();
    } finally {
      setBatchActionLoading(false);
    }
  };

  const handleBatchReject = async () => {
    if (selectedCodes.length === 0 || !token) return;
    setBatchActionLoading(true);
    try {
      await Promise.all(
        selectedCodes.map((code) =>
          adminApi.reviewApproval(
            code,
            { action: "REJECT", reason: "Batch rejected by admin" },
            token
          )
        )
      );
      setSelectedCodes([]);
      fetchRooms();
    } finally {
      setBatchActionLoading(false);
    }
  };

  const handleDeleteSingle = async () => {
    if (!roomToDelete || !token) return;
    setDeleting(true);
    try {
      const res = await adminApi.deleteRoom(roomToDelete.code, token);
      if (res.success) {
        toast.success(`Room "${roomToDelete.name}" deleted successfully.`);
        setRooms((prev) => prev.filter((r) => r.code !== roomToDelete.code));
        setSelectedCodes((prev) => prev.filter((c) => c !== roomToDelete.code));
        setRoomToDelete(null);
      } else {
        toast.error(res.message || "Failed to delete room.");
      }
    } catch {
      toast.error("An error occurred while deleting the room.");
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteBatch = async () => {
    if (selectedCodes.length === 0 || !token) return;
    setDeleting(true);
    try {
      await Promise.all(
        selectedCodes.map((code) => adminApi.deleteRoom(code, token))
      );
      toast.success(`${selectedCodes.length} room(s) deleted successfully.`);
      setSelectedCodes([]);
      setIsBatchDeleting(false);
      fetchRooms();
    } catch {
      toast.error("An error occurred while deleting selected rooms.");
    } finally {
      setDeleting(false);
    }
  };

  const fetchRooms = () => {
    setLoading(true);
    const params: { search?: string; approvalStatus?: string; status?: string } = {};
    if (search.trim()) params.search = search.trim();
    if (filter === "PENDING") params.approvalStatus = "PENDING";
    else if (filter === "REJECTED") params.approvalStatus = "REJECTED";
    else if (filter === "ACTIVE") params.status = "ACTIVE";
    else if (filter === "COMPLETED") params.status = "COMPLETED";

    adminApi
      .getAllRooms(params, token)
      .then((res) => {
        if (res.success && res.data?.rooms) {
          setRooms(res.data.rooms);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchRooms();
  }, [filter, token]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchRooms();
  };

  const totalPages = Math.max(1, Math.ceil(rooms.length / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);
  const paginatedRooms = rooms.slice(
    (validCurrentPage - 1) * pageSize,
    validCurrentPage * pageSize
  );

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleApprove = async (code: string) => {
    setApprovingCode(code);
    try {
      await onApproveRoom(code);
      fetchRooms();
    } finally {
      setApprovingCode(null);
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Group Discussion Rooms</h2>
          <p className="text-sm text-muted-foreground">
            Review room submissions, manage statuses, and approve discussions.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchRooms}
          disabled={loading}
        >
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search rooms..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </form>

        <div className="flex items-center gap-1">
          {(["ALL", "PENDING", "ACTIVE", "COMPLETED", "REJECTED"] as const).map((f) => (
            <Button
              key={f}
              variant={filter === f ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setFilter(f)}
            >
              {f === "ALL" && "All"}
              {f === "PENDING" && (<><Clock className="mr-1 h-3 w-3" /> Pending</>)}
              {f === "ACTIVE" && (<><Radio className="mr-1 h-3 w-3" /> Live</>)}
              {f === "COMPLETED" && (<><CheckCircle2 className="mr-1 h-3 w-3" /> Done</>)}
              {f === "REJECTED" && (<><XCircle className="mr-1 h-3 w-3" /> Rejected</>)}
            </Button>
          ))}
        </div>
      </div>

      {/* Multiple Action Taker Toolbar */}
      {selectedCodes.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-primary/20 bg-muted/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold text-foreground">{selectedCodes.length}</span> of{" "}
            <span className="text-muted-foreground">{rooms.length} room(s) selected</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs gap-1.5 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10"
              disabled={batchActionLoading}
              onClick={handleBatchApprove}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {batchActionLoading ? "Approving..." : "Approve Selected"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs gap-1.5 border-rose-500/40 text-rose-400 hover:bg-rose-500/10"
              disabled={batchActionLoading}
              onClick={handleBatchReject}
            >
              <XCircle className="h-3.5 w-3.5" />
              {batchActionLoading ? "Rejecting..." : "Reject Selected"}
            </Button>
            <Button
              size="sm"
              variant="destructive"
              className="h-8 text-xs gap-1.5"
              disabled={batchActionLoading || deleting}
              onClick={() => setIsBatchDeleting(true)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Selected
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setSelectedCodes([])}
            >
              Deselect All
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead className="w-[44px] px-3 text-center">
                <Checkbox
                  checked={rooms.length > 0 && selectedCodes.length === rooms.length}
                  onCheckedChange={toggleSelectAll}
                  aria-label="Select all rooms"
                />
              </TableHead>
              <TableHead className="w-[100px]">Code</TableHead>
              <TableHead>Room / Topic</TableHead>
              <TableHead>Host</TableHead>
              <TableHead className="w-[80px]">Duration</TableHead>
              <TableHead className="w-[100px]">Status</TableHead>
              <TableHead className="w-[120px]">Approval</TableHead>
              <TableHead className="w-[100px]">Created</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center">
                  Loading rooms...
                </TableCell>
              </TableRow>
            ) : rooms.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center">
                  No results.
                </TableCell>
              </TableRow>
            ) : (
              paginatedRooms.map((room) => {
                const isPending = room.approvalStatus === "PENDING";
                const isApproved = room.approvalStatus === "APPROVED";
                const isRejected = room.approvalStatus === "REJECTED";
                const isSelected = selectedCodes.includes(room.code);

                return (
                  <TableRow
                    key={room.id}
                    data-state={isSelected ? "selected" : undefined}
                    className={isSelected ? "bg-muted/40" : undefined}
                  >
                    <TableCell className="w-[44px] px-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleSelectOne(room.code)}
                        aria-label={`Select room ${room.code}`}
                      />
                    </TableCell>

                    {/* Code */}
                    <TableCell className="font-mono text-xs">
                      <div className="flex items-center gap-1">
                        <Link
                          to={`/dashboard/rooms/${room.code}`}
                          className="font-medium hover:underline text-foreground"
                        >
                          {room.code}
                        </Link>
                        <button
                          onClick={() => handleCopyCode(room.code)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          {copiedCode === room.code ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                    </TableCell>

                    {/* Room Name & Topic */}
                    <TableCell>
                      <div>
                        <Link
                          to={`/dashboard/rooms/${room.code}`}
                          className="font-medium text-sm hover:underline block text-foreground"
                        >
                          {room.name}
                        </Link>
                        <div className="text-xs text-muted-foreground truncate max-w-[250px]">
                          {room.topic}
                        </div>
                      </div>
                    </TableCell>

                    {/* Host */}
                    <TableCell className="text-sm">
                      {room.host ? (
                        <Link
                          to={`/dashboard/users/${room.host.id}`}
                          className="hover:underline text-foreground"
                        >
                          {room.host.name}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </TableCell>

                    {/* Duration */}
                    <TableCell className="text-sm text-muted-foreground">
                      {room.duration || 30}m
                    </TableCell>

                    {/* Status */}
                    <TableCell>
                      {room.status === "COMPLETED" ? (
                        <Link to={`/room/${room.code}/results`} title="View GD Results">
                          <Badge variant="outline" className="text-violet-400 border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20 cursor-pointer gap-1 transition-colors">
                            <Trophy className="h-3 w-3 text-violet-400" />
                            COMPLETED
                          </Badge>
                        </Link>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground">
                          {room.status === "ACTIVE" && <Radio className="mr-1 h-3 w-3" />}
                          {room.status}
                        </Badge>
                      )}
                    </TableCell>

                    {/* Approval */}
                    <TableCell>
                      <Badge variant="outline" className="text-muted-foreground">
                        {isApproved && <CheckCircle2 className="mr-1 h-3 w-3 fill-green-500 dark:fill-green-400" />}
                        {isPending && <Clock className="mr-1 h-3 w-3" />}
                        {isRejected && <XCircle className="mr-1 h-3 w-3" />}
                        {room.approvalStatus}
                      </Badge>
                    </TableCell>

                    {/* Created */}
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(room.createdAt).toLocaleDateString()}
                    </TableCell>

                    {/* Actions */}
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontalIcon className="h-4 w-4" />
                            <span className="sr-only">Open menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 bg-zinc-950 border border-zinc-800 text-zinc-100 shadow-xl">
                          <DropdownMenuItem asChild className="cursor-pointer">
                            <Link to={`/dashboard/rooms/${room.code}`} className="flex items-center gap-2">
                              <Eye className="size-4 text-muted-foreground shrink-0" />
                              <span>View details</span>
                            </Link>
                          </DropdownMenuItem>
                          {room.status === "COMPLETED" && (
                            <DropdownMenuItem asChild className="cursor-pointer">
                              <Link to={`/room/${room.code}/results`} className="flex items-center gap-2 text-violet-400 focus:text-violet-300">
                                <Trophy className="size-4 text-violet-400 shrink-0" />
                                <span>View GD Results</span>
                              </Link>
                            </DropdownMenuItem>
                          )}
                          {onSelectRoom && (
                            <DropdownMenuItem onClick={() => onSelectRoom(room)} className="cursor-pointer flex items-center gap-2">
                              <ExternalLink className="size-4 text-muted-foreground shrink-0" />
                              <span>Quick preview</span>
                            </DropdownMenuItem>
                          )}
                          {isPending && (
                            <>
                              <DropdownMenuItem
                                disabled={approvingCode === room.code}
                                onClick={() => handleApprove(room.code)}
                                className="cursor-pointer flex items-center gap-2 text-emerald-400 focus:text-emerald-300"
                              >
                                <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />
                                <span>Approve Room</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => onRejectRoom(room)}
                                className="cursor-pointer flex items-center gap-2 text-rose-400 focus:text-rose-300"
                              >
                                <XCircle className="size-4 text-rose-500 shrink-0" />
                                <span>Reject Room</span>
                              </DropdownMenuItem>
                            </>
                          )}
                          {room.status === "ACTIVE" && onMonitorLive && (
                            <DropdownMenuItem onClick={() => onMonitorLive(room)} className="cursor-pointer flex items-center gap-2">
                              <Radio className="size-4 text-indigo-400 shrink-0" />
                              <span>Monitor live</span>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator className="bg-zinc-800/80" />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setRoomToDelete(room)}
                            className="cursor-pointer flex items-center gap-2 text-destructive focus:text-destructive focus:bg-destructive/10 whitespace-nowrap"
                          >
                            <Trash2 className="size-4 shrink-0" />
                            <span>Delete Room</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-2 pt-2 text-xs text-muted-foreground">
        <div>
          {selectedCodes.length} of {rooms.length} room(s) selected.
        </div>

        <div className="flex flex-wrap items-center gap-4 sm:gap-6 lg:gap-8">
          <div className="flex items-center gap-2">
            <span className="font-medium">Rows per page</span>
            <Select
              value={`${pageSize}`}
              onValueChange={(val) => {
                setPageSize(Number(val));
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-[70px] text-xs">
                <SelectValue placeholder={pageSize} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 20, 30, 50].map((size) => (
                  <SelectItem key={size} value={`${size}`} className="text-xs">
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-center font-medium">
            Page {validCurrentPage} of {totalPages}
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setCurrentPage(1)}
              disabled={validCurrentPage <= 1}
              title="First page"
            >
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={validCurrentPage <= 1}
              title="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={validCurrentPage >= totalPages}
              title="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={() => setCurrentPage(totalPages)}
              disabled={validCurrentPage >= totalPages}
              title="Last page"
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Delete Single Room Dialog */}
      <Dialog open={Boolean(roomToDelete)} onOpenChange={(open) => !open && setRoomToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> Delete Room
            </DialogTitle>
            <DialogDescription className="pt-2">
              Are you sure you want to permanently delete room{" "}
              <span className="font-semibold text-foreground font-mono">{roomToDelete?.code}</span> (
              {roomToDelete?.name})? This action cannot be undone and will permanently remove all transcripts and records.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button variant="outline" size="sm" onClick={() => setRoomToDelete(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteSingle} disabled={deleting}>
              {deleting ? "Deleting..." : "Confirm Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Batch Rooms Dialog */}
      <Dialog open={isBatchDeleting} onOpenChange={setIsBatchDeleting}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> Delete {selectedCodes.length} Room(s)
            </DialogTitle>
            <DialogDescription className="pt-2">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-foreground">{selectedCodes.length} selected room(s)</span>?
              This action cannot be undone and will permanently remove all associated transcripts and data.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button variant="outline" size="sm" onClick={() => setIsBatchDeleting(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteBatch} disabled={deleting}>
              {deleting ? "Deleting..." : `Delete ${selectedCodes.length} Room(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
