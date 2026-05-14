import { useState } from "react";
import {
  useListUsers, useCreateUser, useGenerateUser, useUpdateUser, useDeleteUser, useResetUserDevice, useGetUserSessions,
  getListUsersQueryKey, getGetUserSessionsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Users, Plus, Search, Shuffle, Trash2, Power, RefreshCw, Clock, ChevronLeft, ChevronRight, Eye
} from "lucide-react";
import type { User } from "@workspace/api-client-react";

const PREMIUM_OPTIONS = [
  { label: "15 Days", value: "15" },
  { label: "1 Month (30 days)", value: "30" },
  { label: "3 Months", value: "90" },
  { label: "Custom", value: "custom" },
];

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState<number | null>(null);
  const [form, setForm] = useState({ username: "", password: "", premiumDays: "30" });
  const [customDays, setCustomDays] = useState("");

  const { data, isLoading } = useListUsers(
    { page, limit: 20, search: debouncedSearch || undefined },
    { query: { queryKey: getListUsersQueryKey({ page, limit: 20, search: debouncedSearch }) } }
  );

  const { data: sessions = [], isLoading: sessionsLoading } = useGetUserSessions(
    sessionsOpen!,
    { query: { enabled: !!sessionsOpen, queryKey: getGetUserSessionsQueryKey(sessionsOpen!) } }
  );

  const refetch = () => qc.invalidateQueries({ queryKey: ["listUsers"] });

  const createUser = useCreateUser({
    mutation: {
      onSuccess: (u) => {
        toast({ title: "User created", description: `${u.username} added` });
        setCreateOpen(false);
        refetch();
      },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const generateUser = useGenerateUser({
    mutation: {
      onSuccess: (u: any) => {
        toast({ title: "User generated!", description: `${u.username} / ${u.generatedPassword}` });
        refetch();
      },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const updateUser = useUpdateUser({
    mutation: {
      onSuccess: () => { toast({ title: "User updated" }); refetch(); },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const deleteUser = useDeleteUser({
    mutation: {
      onSuccess: () => { toast({ title: "User deleted" }); refetch(); },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const resetDevice = useResetUserDevice({
    mutation: {
      onSuccess: () => { toast({ title: "Device lock reset" }); refetch(); },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const getPremiumDays = () => {
    if (form.premiumDays === "custom") return parseInt(customDays) || 30;
    return parseInt(form.premiumDays);
  };

  const isPremiumExpired = (user: User) => {
    if (!user.premiumExpiresAt) return true;
    return new Date(user.premiumExpiresAt) < new Date();
  };

  const users = data?.users ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black flex items-center gap-2">
              <Users size={20} className="text-primary" /> User Management
            </h1>
            <p className="text-muted-foreground text-sm">{total} total users</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => generateUser.mutate({ data: { premiumDays: 30 } })} className="gap-1.5 border-border/70" data-testid="button-generate-user">
              <Shuffle size={13} /> Generate
            </Button>
            <Button size="sm" className="gap-1.5 bg-primary hover:bg-primary/90" onClick={() => setCreateOpen(true)} data-testid="button-create-user">
              <Plus size={13} /> Create User
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { setDebouncedSearch(search); setPage(1); } }}
              placeholder="Search by username..."
              className="pl-9 bg-background/50"
              data-testid="input-search-users"
            />
          </div>
          <Button size="sm" variant="outline" onClick={() => { setDebouncedSearch(search); setPage(1); }} data-testid="button-search-users">
            Search
          </Button>
        </div>

        {/* Users table */}
        <div className="glass-panel rounded-xl border border-border/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide">User</th>
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide">Status</th>
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide hidden md:table-cell">Premium Expires</th>
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide hidden lg:table-cell">Last Login</th>
                  <th className="text-right p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-border/30">
                        <td className="p-3"><Skeleton className="h-4 w-32" /></td>
                        <td className="p-3"><Skeleton className="h-4 w-20" /></td>
                        <td className="p-3 hidden md:table-cell"><Skeleton className="h-4 w-24" /></td>
                        <td className="p-3 hidden lg:table-cell"><Skeleton className="h-4 w-24" /></td>
                        <td className="p-3"><Skeleton className="h-4 w-24 ml-auto" /></td>
                      </tr>
                    ))
                  : users.map((u) => (
                      <tr key={u.id} className="border-b border-border/30 hover:bg-secondary/20 transition-colors" data-testid={`row-user-${u.id}`}>
                        <td className="p-3">
                          <div>
                            <p className="font-semibold text-foreground">{u.username}</p>
                            {u.deviceId && <p className="text-xs text-muted-foreground">Device locked</p>}
                          </div>
                        </td>
                        <td className="p-3">
                          <Badge variant="outline" className={u.isActive ? "border-green-500/50 text-green-400 bg-green-500/10" : "border-red-500/50 text-red-400 bg-red-500/10"}>
                            {u.isActive ? "Active" : "Disabled"}
                          </Badge>
                        </td>
                        <td className="p-3 hidden md:table-cell">
                          {u.premiumExpiresAt ? (
                            <span className={`text-xs ${isPremiumExpired(u) ? "text-red-400" : "text-green-400"}`}>
                              {isPremiumExpired(u) ? "Expired" : new Date(u.premiumExpiresAt).toLocaleDateString()}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="p-3 hidden lg:table-cell">
                          <span className="text-xs text-muted-foreground">
                            {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : "-"}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="sm" variant="ghost"
                              onClick={() => setSessionsOpen(u.id)}
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
                              data-testid={`button-sessions-${u.id}`}
                              title="View sessions"
                            >
                              <Eye size={13} />
                            </Button>
                            <Button
                              size="sm" variant="ghost"
                              onClick={() => updateUser.mutate({ userId: u.id, data: { isActive: !u.isActive } })}
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-yellow-400"
                              data-testid={`button-toggle-${u.id}`}
                              title={u.isActive ? "Disable" : "Enable"}
                            >
                              <Power size={13} />
                            </Button>
                            <Button
                              size="sm" variant="ghost"
                              onClick={() => updateUser.mutate({ userId: u.id, data: { premiumDays: 30 } })}
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-green-400"
                              data-testid={`button-extend-${u.id}`}
                              title="Extend 30 days"
                            >
                              <Clock size={13} />
                            </Button>
                            {u.deviceId && (
                              <Button
                                size="sm" variant="ghost"
                                onClick={() => resetDevice.mutate({ userId: u.id })}
                                className="h-7 w-7 p-0 text-muted-foreground hover:text-blue-400"
                                data-testid={`button-reset-device-${u.id}`}
                                title="Reset device lock"
                              >
                                <RefreshCw size={13} />
                              </Button>
                            )}
                            <Button
                              size="sm" variant="ghost"
                              onClick={() => { if (confirm("Delete this user?")) deleteUser.mutate({ userId: u.id }); }}
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                              data-testid={`button-delete-${u.id}`}
                              title="Delete"
                            >
                              <Trash2 size={13} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-3 border-t border-border/50">
              <span className="text-xs text-muted-foreground">Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1} data-testid="button-users-page-prev">
                  <ChevronLeft size={13} />
                </Button>
                <Button size="sm" variant="outline" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages} data-testid="button-users-page-next">
                  <ChevronRight size={13} />
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Create User Dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="glass-panel border-primary/20">
            <DialogHeader>
              <DialogTitle>Create Premium User</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Username</Label>
                <Input
                  data-testid="input-create-username"
                  value={form.username}
                  onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                  placeholder="Enter username"
                  className="bg-background/50"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Password</Label>
                <Input
                  data-testid="input-create-password"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="Enter password"
                  className="bg-background/50"
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1.5 block">Premium Duration</Label>
                <Select value={form.premiumDays} onValueChange={(v) => setForm((f) => ({ ...f, premiumDays: v }))}>
                  <SelectTrigger className="bg-background/50" data-testid="select-premium-duration">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PREMIUM_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.premiumDays === "custom" && (
                  <Input
                    data-testid="input-custom-days"
                    className="mt-2 bg-background/50"
                    placeholder="Number of days"
                    type="number"
                    value={customDays}
                    onChange={(e) => setCustomDays(e.target.value)}
                  />
                )}
              </div>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setCreateOpen(false)} className="flex-1" data-testid="button-cancel-create">Cancel</Button>
                <Button
                  className="flex-1 bg-primary"
                  disabled={createUser.isPending || !form.username || !form.password}
                  onClick={() => createUser.mutate({ data: { username: form.username, password: form.password, premiumDays: getPremiumDays() } })}
                  data-testid="button-confirm-create"
                >
                  {createUser.isPending ? "Creating..." : "Create User"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Sessions Dialog */}
        <Dialog open={!!sessionsOpen} onOpenChange={() => setSessionsOpen(null)}>
          <DialogContent className="glass-panel border-primary/20 max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Clock size={16} className="text-primary" /> Login History
              </DialogTitle>
            </DialogHeader>
            <div className="max-h-80 overflow-y-auto space-y-2">
              {sessionsLoading
                ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)
                : sessions.length > 0
                ? sessions.map((s) => (
                    <div key={s.id} className="p-3 rounded-lg bg-secondary/30 border border-border/30 text-xs space-y-1" data-testid={`row-session-${s.id}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-muted-foreground">{s.deviceId}</span>
                        <span className="text-muted-foreground">{new Date(s.createdAt).toLocaleString()}</span>
                      </div>
                      {s.ipAddress && <span className="text-muted-foreground">IP: {s.ipAddress}</span>}
                    </div>
                  ))
                : <p className="text-center text-muted-foreground py-6">No sessions found</p>
              }
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
