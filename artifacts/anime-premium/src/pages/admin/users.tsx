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
  Users, Plus, Search, Shuffle, Trash2, Power, RefreshCw, Clock,
  ChevronLeft, ChevronRight, Eye, EyeOff, Copy, Check, Info, CalendarDays
} from "lucide-react";
import type { User } from "@workspace/api-client-react";

const PREMIUM_OPTIONS = [
  { label: "15 Days", value: "15" },
  { label: "1 Month (30 days)", value: "30" },
  { label: "3 Months", value: "90" },
  { label: "Custom", value: "custom" },
];

function PasswordCell({ password }: { password: string | null | undefined }) {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  if (!password) return <span className="text-xs text-muted-foreground italic">—</span>;

  const handleCopy = () => {
    navigator.clipboard.writeText(password);
    setCopied(true);
    toast({ title: "Password copied!" });
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex items-center gap-1">
      <code className="text-xs font-mono bg-secondary/60 px-1.5 py-0.5 rounded border border-border/50 text-foreground/90 max-w-[100px] truncate">
        {show ? password : "••••••••"}
      </code>
      <button
        onClick={() => setShow((s) => !s)}
        className="p-0.5 text-muted-foreground hover:text-primary transition-colors"
        title={show ? "Hide" : "Reveal"}
      >
        {show ? <EyeOff size={11} /> : <Eye size={11} />}
      </button>
      <button
        onClick={handleCopy}
        className="p-0.5 text-muted-foreground hover:text-green-400 transition-colors"
        title="Copy"
      >
        {copied ? <Check size={11} className="text-green-400" /> : <Copy size={11} />}
      </button>
    </div>
  );
}

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [sessionsOpen, setSessionsOpen] = useState<string | null>(null);
  const [premiumEditUser, setPremiumEditUser] = useState<User | null>(null);
  const [premiumEditMode, setPremiumEditMode] = useState<"days" | "date">("days");
  const [premiumEditDays, setPremiumEditDays] = useState("30");
  const [premiumEditCustomDays, setPremiumEditCustomDays] = useState("");
  const [premiumEditDate, setPremiumEditDate] = useState("");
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

  const openPremiumEdit = (u: User) => {
    setPremiumEditUser(u);
    setPremiumEditMode("days");
    setPremiumEditDays("30");
    setPremiumEditCustomDays("");
    // prefill date with current expiry or today
    const base = u.premiumExpiresAt && new Date(u.premiumExpiresAt) > new Date()
      ? new Date(u.premiumExpiresAt)
      : new Date();
    setPremiumEditDate(base.toISOString().split("T")[0]);
  };

  const applyPremiumEdit = () => {
    if (!premiumEditUser) return;
    if (premiumEditMode === "date") {
      if (!premiumEditDate) return;
      updateUser.mutate({ userId: premiumEditUser.id, data: { premiumExpiresAt: new Date(premiumEditDate).toISOString() } });
    } else {
      const days = premiumEditDays === "custom" ? parseInt(premiumEditCustomDays) || 30 : parseInt(premiumEditDays);
      updateUser.mutate({ userId: premiumEditUser.id, data: { premiumDays: days } });
    }
    setPremiumEditUser(null);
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
      <div className="max-w-7xl mx-auto px-4">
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
                <tr className="border-b border-border/50 bg-secondary/20">
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide">Username</th>
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide">Password</th>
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
                        <td className="p-3"><Skeleton className="h-4 w-28" /></td>
                        <td className="p-3"><Skeleton className="h-4 w-24" /></td>
                        <td className="p-3"><Skeleton className="h-4 w-20" /></td>
                        <td className="p-3 hidden md:table-cell"><Skeleton className="h-4 w-24" /></td>
                        <td className="p-3 hidden lg:table-cell"><Skeleton className="h-4 w-24" /></td>
                        <td className="p-3"><Skeleton className="h-4 w-24 ml-auto" /></td>
                      </tr>
                    ))
                  : users.map((u) => (
                      <tr key={u.id} className="border-b border-border/30 hover:bg-secondary/20 transition-colors" data-testid={`row-user-${u.id}`}>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <div>
                              <p className="font-bold text-foreground font-mono">{u.username}</p>
                              {u.deviceId && <p className="text-xs text-amber-400/80">🔒 Device locked</p>}
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <PasswordCell password={u.plainPassword} />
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
                              onClick={() => setDetailUser(u)}
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
                              data-testid={`button-detail-${u.id}`}
                              title="Full details"
                            >
                              <Info size={13} />
                            </Button>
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
                              onClick={() => openPremiumEdit(u)}
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-green-400"
                              data-testid={`button-extend-${u.id}`}
                              title="Edit premium"
                            >
                              <CalendarDays size={13} />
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

        {/* User Detail Dialog */}
        <Dialog open={!!detailUser} onOpenChange={() => setDetailUser(null)}>
          <DialogContent className="glass-panel border-primary/20 max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Info size={16} className="text-primary" /> User Details
              </DialogTitle>
            </DialogHeader>
            {detailUser && (
              <div className="space-y-3 pt-1">
                {/* Username */}
                <div className="p-3 rounded-lg bg-secondary/30 border border-border/40">
                  <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wide font-semibold">Username</p>
                  <div className="flex items-center justify-between">
                    <code className="text-base font-bold font-mono text-primary">{detailUser.username}</code>
                    <button
                      onClick={() => { navigator.clipboard.writeText(detailUser.username); toast({ title: "Username copied!" }); }}
                      className="text-muted-foreground hover:text-primary transition-colors"
                    >
                      <Copy size={13} />
                    </button>
                  </div>
                </div>

                {/* Password */}
                <div className="p-3 rounded-lg bg-secondary/30 border border-border/40">
                  <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wide font-semibold">Password</p>
                  {detailUser.plainPassword ? (
                    <div className="flex items-center justify-between">
                      <code className="text-base font-bold font-mono text-green-400">{detailUser.plainPassword}</code>
                      <button
                        onClick={() => { navigator.clipboard.writeText(detailUser.plainPassword!); toast({ title: "Password copied!" }); }}
                        className="text-muted-foreground hover:text-green-400 transition-colors"
                      >
                        <Copy size={13} />
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">Not stored (old account)</p>
                  )}
                </div>

                {/* Other details */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-secondary/20 border border-border/30">
                    <p className="text-muted-foreground mb-0.5">Status</p>
                    <Badge variant="outline" className={detailUser.isActive ? "border-green-500/50 text-green-400 bg-green-500/10 text-xs" : "border-red-500/50 text-red-400 bg-red-500/10 text-xs"}>
                      {detailUser.isActive ? "Active" : "Disabled"}
                    </Badge>
                  </div>
                  <div className="p-2.5 rounded-lg bg-secondary/20 border border-border/30">
                    <p className="text-muted-foreground mb-0.5">Device</p>
                    <p className={detailUser.deviceId ? "text-amber-400 font-semibold" : "text-muted-foreground"}>
                      {detailUser.deviceId ? "Locked" : "Unlocked"}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-secondary/20 border border-border/30">
                    <p className="text-muted-foreground mb-0.5">Premium Until</p>
                    <p className={isPremiumExpired(detailUser) ? "text-red-400" : "text-green-400"}>
                      {detailUser.premiumExpiresAt ? new Date(detailUser.premiumExpiresAt).toLocaleDateString() : "None"}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-secondary/20 border border-border/30">
                    <p className="text-muted-foreground mb-0.5">Last Login IP</p>
                    <p className="text-foreground/80 font-mono text-xs">{detailUser.lastLoginIp || "—"}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-secondary/20 border border-border/30 col-span-2">
                    <p className="text-muted-foreground mb-0.5">Last Login</p>
                    <p className="text-foreground/80">{detailUser.lastLoginAt ? new Date(detailUser.lastLoginAt).toLocaleString() : "—"}</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-secondary/20 border border-border/30 col-span-2">
                    <p className="text-muted-foreground mb-0.5">Created</p>
                    <p className="text-foreground/80">{new Date(detailUser.createdAt).toLocaleString()}</p>
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  {detailUser.deviceId && (
                    <Button
                      size="sm" variant="outline"
                      className="flex-1 border-blue-500/40 text-blue-400 hover:bg-blue-500/10 gap-1"
                      onClick={() => { resetDevice.mutate({ userId: detailUser.id }); setDetailUser(null); }}
                    >
                      <RefreshCw size={12} /> Reset Device
                    </Button>
                  )}
                  <Button
                    size="sm" variant="outline"
                    className="flex-1 border-border/60 gap-1"
                    onClick={() => { setSessionsOpen(detailUser.id); setDetailUser(null); }}
                  >
                    <Clock size={12} /> Sessions
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Premium Edit Dialog */}
        <Dialog open={!!premiumEditUser} onOpenChange={(o) => { if (!o) setPremiumEditUser(null); }}>
          <DialogContent className="glass-panel border-primary/20 max-w-sm">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CalendarDays size={16} className="text-green-400" />
                Edit Premium — <span className="text-primary font-mono">{premiumEditUser?.username}</span>
              </DialogTitle>
            </DialogHeader>
            {premiumEditUser && (
              <div className="space-y-4 pt-1">
                <div className="p-3 rounded-lg bg-secondary/30 border border-border/40 text-xs">
                  <p className="text-muted-foreground mb-1">Current expiry</p>
                  <p className={isPremiumExpired(premiumEditUser) ? "text-red-400 font-semibold" : "text-green-400 font-semibold"}>
                    {premiumEditUser.premiumExpiresAt
                      ? new Date(premiumEditUser.premiumExpiresAt).toLocaleString()
                      : "No premium"}
                  </p>
                </div>

                {/* Mode toggle */}
                <div className="flex rounded-lg border border-border/50 overflow-hidden">
                  <button
                    onClick={() => setPremiumEditMode("days")}
                    className={`flex-1 py-2 text-xs font-semibold transition-colors ${premiumEditMode === "days" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    Add Days
                  </button>
                  <button
                    onClick={() => setPremiumEditMode("date")}
                    className={`flex-1 py-2 text-xs font-semibold transition-colors ${premiumEditMode === "date" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    Set Exact Date
                  </button>
                </div>

                {premiumEditMode === "days" ? (
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground block">Duration to add</Label>
                    <Select value={premiumEditDays} onValueChange={setPremiumEditDays}>
                      <SelectTrigger className="bg-background/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="15">15 Days</SelectItem>
                        <SelectItem value="30">1 Month (30 days)</SelectItem>
                        <SelectItem value="60">2 Months</SelectItem>
                        <SelectItem value="90">3 Months</SelectItem>
                        <SelectItem value="180">6 Months</SelectItem>
                        <SelectItem value="365">1 Year</SelectItem>
                        <SelectItem value="custom">Custom</SelectItem>
                      </SelectContent>
                    </Select>
                    {premiumEditDays === "custom" && (
                      <Input
                        type="number"
                        className="bg-background/50"
                        placeholder="Number of days"
                        value={premiumEditCustomDays}
                        onChange={(e) => setPremiumEditCustomDays(e.target.value)}
                      />
                    )}
                    <p className="text-xs text-muted-foreground">
                      Days are added from current expiry (or today if expired).
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground block">Set premium expiry date</Label>
                    <Input
                      type="date"
                      className="bg-background/50"
                      value={premiumEditDate}
                      onChange={(e) => setPremiumEditDate(e.target.value)}
                      min={new Date().toISOString().split("T")[0]}
                    />
                    <p className="text-xs text-muted-foreground">
                      Premium will expire at end of this date.
                    </p>
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <Button variant="outline" onClick={() => setPremiumEditUser(null)} className="flex-1">Cancel</Button>
                  <Button
                    className="flex-1 bg-green-600 hover:bg-green-700"
                    onClick={applyPremiumEdit}
                    disabled={updateUser.isPending || (premiumEditMode === "days" && premiumEditDays === "custom" && !premiumEditCustomDays) || (premiumEditMode === "date" && !premiumEditDate)}
                  >
                    {updateUser.isPending ? "Saving..." : "Apply"}
                  </Button>
                </div>
              </div>
            )}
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
