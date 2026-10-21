import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Shield,
  Users,
  RefreshCw,
  MoreHorizontalIcon,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Trash2,
  Eye,
  ExternalLink,
  UserCheck,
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { adminApi, type AdminUser } from "@/lib/api";

interface AdminUsersTabProps {
  token?: string;
  onSelectUser: (user: AdminUser) => void;
}

export function AdminUsersTab({ token, onSelectUser }: AdminUsersTabProps) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | "ADMIN" | "USER">("ALL");
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [batchActionLoading, setBatchActionLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);
  const [isBatchDeleting, setIsBatchDeleting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const toggleSelectAll = () => {
    if (selectedUserIds.length === users.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(users.map((u) => u.id));
    }
  };

  const toggleSelectOne = (id: number) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleBatchRole = async (targetRole: "ADMIN" | "USER") => {
    if (selectedUserIds.length === 0 || !token) return;
    setBatchActionLoading(true);
    try {
      await Promise.all(
        selectedUserIds.map((id) =>
          adminApi.updateUserRole(id, targetRole, token)
        )
      );
      setSelectedUserIds([]);
      fetchUsers();
    } finally {
      setBatchActionLoading(false);
    }
  };

  const handleDeleteSingleUser = async () => {
    if (!userToDelete || !token) return;
    setDeleting(true);
    try {
      const res = await adminApi.deleteUser(userToDelete.id, token);
      if (res.success) {
        toast.success(`Member "${userToDelete.name}" deleted successfully.`);
        setUsers((prev) => prev.filter((u) => u.id !== userToDelete.id));
        setSelectedUserIds((prev) => prev.filter((id) => id !== userToDelete.id));
        setUserToDelete(null);
      } else {
        toast.error(res.message || "Failed to delete member.");
      }
    } catch {
      toast.error("An error occurred while deleting member.");
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteBatchUsers = async () => {
    if (selectedUserIds.length === 0 || !token) return;
    setDeleting(true);
    try {
      await Promise.all(
        selectedUserIds.map((id) => adminApi.deleteUser(id, token))
      );
      toast.success(`${selectedUserIds.length} member(s) deleted successfully.`);
      setSelectedUserIds([]);
      setIsBatchDeleting(false);
      fetchUsers();
    } catch {
      toast.error("An error occurred while deleting selected members.");
    } finally {
      setDeleting(false);
    }
  };

  const fetchUsers = () => {
    setLoading(true);
    const params: { search?: string; role?: string } = {};
    if (search.trim()) params.search = search.trim();
    if (roleFilter !== "ALL") params.role = roleFilter;

    adminApi
      .getUsers(params, token)
      .then((res) => {
        if (res.success && res.data?.users) {
          setUsers(res.data.users);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchUsers();
  }, [roleFilter, token]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchUsers();
  };

  const totalPages = Math.max(1, Math.ceil(users.length / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);
  const paginatedUsers = users.slice(
    (validCurrentPage - 1) * pageSize,
    validCurrentPage * pageSize
  );

  const handleToggleRole = async (user: AdminUser) => {
    const targetRole = user.role === "ADMIN" ? "USER" : "ADMIN";
    setTogglingId(user.id);
    try {
      const res = await adminApi.updateUserRole(user.id, targetRole, token);
      if (res.success) {
        setUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, role: targetRole === "USER" ? null : "ADMIN" } : u))
        );
      }
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Members & Roles</h2>
          <p className="text-sm text-muted-foreground">
            Manage user accounts and roles.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchUsers}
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
            placeholder="Search members..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </form>

        <div className="flex items-center gap-1">
          <Button
            variant={roleFilter === "ALL" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setRoleFilter("ALL")}
          >
            All
          </Button>
          <Button
            variant={roleFilter === "ADMIN" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setRoleFilter("ADMIN")}
          >
            <Shield className="mr-1 h-3 w-3" />
            Admins
          </Button>
          <Button
            variant={roleFilter === "USER" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setRoleFilter("USER")}
          >
            <Users className="mr-1 h-3 w-3" />
            Members
          </Button>
        </div>
      </div>

      {/* Multiple Action Taker Toolbar */}
      {selectedUserIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-primary/20 bg-muted/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold text-foreground">{selectedUserIds.length}</span> of{" "}
            <span className="text-muted-foreground">{users.length} member(s) selected</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs gap-1.5 border-violet-500/40 text-violet-400 hover:bg-violet-500/10"
              disabled={batchActionLoading}
              onClick={() => handleBatchRole("ADMIN")}
            >
              <Shield className="h-3.5 w-3.5" />
              {batchActionLoading ? "Updating..." : "Make Admin"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs gap-1.5 border-zinc-500/40 text-zinc-300 hover:bg-zinc-500/10"
              disabled={batchActionLoading}
              onClick={() => handleBatchRole("USER")}
            >
              <Users className="h-3.5 w-3.5" />
              {batchActionLoading ? "Updating..." : "Make Member"}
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
              onClick={() => setSelectedUserIds([])}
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
                  checked={users.length > 0 && selectedUserIds.length === users.length}
                  onCheckedChange={toggleSelectAll}
                  aria-label="Select all members"
                />
              </TableHead>
              <TableHead className="w-[60px]">ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="w-[100px]">Role</TableHead>
              <TableHead className="w-[90px] text-right">Hosted</TableHead>
              <TableHead className="w-[90px] text-right">Joined</TableHead>
              <TableHead className="w-[100px]">Since</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center">
                  Loading members...
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center">
                  No results.
                </TableCell>
              </TableRow>
            ) : (
              paginatedUsers.map((user) => {
                const isSelected = selectedUserIds.includes(user.id);
                return (
                  <TableRow
                    key={user.id}
                    data-state={isSelected ? "selected" : undefined}
                    className={isSelected ? "bg-muted/40" : undefined}
                  >
                    <TableCell className="w-[44px] px-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleSelectOne(user.id)}
                        aria-label={`Select member ${user.name}`}
                      />
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {user.id}
                    </TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8 rounded-full border border-border/80 shrink-0 shadow-xs">
                          {user.avatarUrl && (
                            <AvatarImage
                              src={user.avatarUrl}
                              alt={user.name}
                              className="object-cover rounded-full"
                            />
                          )}
                          <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
                            {(user.name || "U").slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <Link
                          to={`/dashboard/users/${user.id}`}
                          className="hover:underline text-foreground truncate max-w-[200px] font-medium"
                        >
                          {user.name}
                        </Link>
                      </div>
                    </TableCell>
                  <TableCell className="text-muted-foreground">
                    {user.email}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-muted-foreground">
                      {user.role === "ADMIN" && <Shield className="mr-1 h-3 w-3" />}
                      {user.role === "ADMIN" ? "Admin" : "Member"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {user._count?.rooms || 0}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {user._count?.participants || 0}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </TableCell>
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
                          <Link to={`/dashboard/users/${user.id}`} className="flex items-center gap-2">
                            <Eye className="size-4 text-muted-foreground shrink-0" />
                            <span>View details</span>
                          </Link>
                        </DropdownMenuItem>
                        {onSelectUser && (
                          <DropdownMenuItem onClick={() => onSelectUser(user)} className="cursor-pointer flex items-center gap-2">
                            <ExternalLink className="size-4 text-muted-foreground shrink-0" />
                            <span>Quick preview</span>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem asChild className="cursor-pointer">
                          <Link to={`/profile/${user.id}`} className="flex items-center gap-2">
                            <UserCheck className="size-4 text-muted-foreground shrink-0" />
                            <span>Public profile</span>
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="bg-zinc-800/80" />
                        <DropdownMenuItem
                          disabled={togglingId === user.id}
                          onClick={() => handleToggleRole(user)}
                          className="cursor-pointer flex items-center gap-2"
                        >
                          <Shield className="size-4 text-muted-foreground shrink-0" />
                          <span>{user.role === "ADMIN" ? "Demote to Member" : "Make Admin"}</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="bg-zinc-800/80" />
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => setUserToDelete(user)}
                          className="cursor-pointer flex items-center gap-2 text-destructive focus:text-destructive focus:bg-destructive/10 whitespace-nowrap"
                        >
                          <Trash2 className="size-4 shrink-0" />
                          <span>Delete Member</span>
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
          {selectedUserIds.length} of {users.length} member(s) selected.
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

      {/* Delete Single Member Dialog */}
      <Dialog open={Boolean(userToDelete)} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> Delete Member
            </DialogTitle>
            <DialogDescription className="pt-2">
              Are you sure you want to permanently delete member{" "}
              <span className="font-semibold text-foreground">{userToDelete?.name}</span> (
              {userToDelete?.email})? This action cannot be undone and will permanently remove this account and its associated data.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button variant="outline" size="sm" onClick={() => setUserToDelete(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteSingleUser} disabled={deleting}>
              {deleting ? "Deleting..." : "Confirm Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Batch Members Dialog */}
      <Dialog open={isBatchDeleting} onOpenChange={setIsBatchDeleting}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> Delete {selectedUserIds.length} Member(s)
            </DialogTitle>
            <DialogDescription className="pt-2">
              Are you sure you want to permanently delete{" "}
              <span className="font-semibold text-foreground">{selectedUserIds.length} selected member(s)</span>?
              This action cannot be undone and will permanently remove their accounts and associated records.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button variant="outline" size="sm" onClick={() => setIsBatchDeleting(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteBatchUsers} disabled={deleting}>
              {deleting ? "Deleting..." : `Delete ${selectedUserIds.length} Member(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
