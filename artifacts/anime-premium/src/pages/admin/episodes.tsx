import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useGetAnime, useAddEpisode, useUpdateEpisode, useDeleteEpisode, getGetAnimeQueryKey, getGetRecentAnimeQueryKey, getGetFeaturedAnimeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, ChevronLeft, HardDrive, Send } from "lucide-react";
import type { Episode } from "@workspace/api-client-react";

function isTelegramUrl(url: string) {
  return url.includes("t.me") || url.includes("telegram.me") || url.includes("telegram.org");
}

function isDriveUrl(url: string) {
  return url.includes("drive.google.com") || url.includes("docs.google.com");
}

export default function AdminEpisodesPage() {
  const params = useParams<{ id: string }>();
  const animeId = parseInt(params.id || "0");
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editEpisode, setEditEpisode] = useState<Episode | null>(null);
  const [form, setForm] = useState({ episodeNumber: "", title: "", driveUrl: "", telegramUrl: "" });

  const { data: anime, isLoading } = useGetAnime(animeId, {
    query: { enabled: !!animeId, queryKey: getGetAnimeQueryKey(animeId) },
  });

  const refetch = () => {
    qc.invalidateQueries({ queryKey: getGetAnimeQueryKey(animeId) });
    qc.invalidateQueries({ queryKey: getGetRecentAnimeQueryKey() });
    qc.invalidateQueries({ queryKey: getGetFeaturedAnimeQueryKey() });
  };

  const addEpisode = useAddEpisode({
    mutation: {
      onSuccess: () => { toast({ title: "Episode added" }); setFormOpen(false); refetch(); },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const updateEpisode = useUpdateEpisode({
    mutation: {
      onSuccess: () => { toast({ title: "Episode updated" }); setFormOpen(false); setEditEpisode(null); refetch(); },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const deleteEpisode = useDeleteEpisode({
    mutation: {
      onSuccess: () => { toast({ title: "Episode deleted" }); refetch(); },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const openAdd = () => {
    setEditEpisode(null);
    setForm({ episodeNumber: "", title: "", driveUrl: "", telegramUrl: "" });
    setFormOpen(true);
  };

  const openEdit = (ep: Episode) => {
    setEditEpisode(ep);
    const existingUrl = ep.videoUrl ?? "";
    setForm({
      episodeNumber: ep.episodeNumber.toString(),
      title: ep.title,
      driveUrl: isDriveUrl(existingUrl) ? existingUrl : "",
      telegramUrl: isTelegramUrl(existingUrl) ? existingUrl : "",
    });
    setFormOpen(true);
  };

  const handleSubmit = () => {
    // Drive takes priority; fallback to telegram; fallback to existing (edit only)
    const videoUrl = form.driveUrl.trim() || form.telegramUrl.trim() || null;
    if (editEpisode) {
      updateEpisode.mutate({
        animeId, episodeId: editEpisode.id,
        data: {
          episodeNumber: parseInt(form.episodeNumber) || null,
          title: form.title || null,
          videoUrl,
        },
      });
    } else {
      addEpisode.mutate({
        animeId,
        data: {
          episodeNumber: parseInt(form.episodeNumber),
          title: form.title,
          videoUrl: videoUrl ?? "",
        },
      });
    }
  };

  const getVideoLabel = (ep: Episode) => {
    if (!ep.videoUrl) return null;
    if (ep.videoUrl.startsWith("/objects/")) return { icon: <span className="text-green-400 text-xs">🎬</span>, label: "Uploaded", color: "text-green-400" };
    if (isTelegramUrl(ep.videoUrl)) return { icon: <Send size={10} />, label: "Telegram", color: "text-blue-400" };
    if (isDriveUrl(ep.videoUrl)) return { icon: <HardDrive size={10} />, label: "Drive", color: "text-purple-400" };
    return { icon: <span className="text-xs">🔗</span>, label: "Link", color: "text-muted-foreground" };
  };

  const isSaveDisabled =
    addEpisode.isPending || updateEpisode.isPending ||
    !form.episodeNumber || !form.title ||
    (!editEpisode && !form.driveUrl.trim() && !form.telegramUrl.trim());

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="max-w-4xl mx-auto px-4">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/admin/anime")} className="mb-4 text-muted-foreground gap-1" data-testid="button-back-to-anime">
          <ChevronLeft size={14} /> Back to Anime
        </Button>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-foreground">
              {isLoading ? "..." : anime?.title ?? "Episodes"}
            </h1>
            <p className="text-muted-foreground text-sm">{anime?.episodes?.length ?? 0} episodes</p>
          </div>
          <Button size="sm" className="gap-1.5 bg-primary" onClick={openAdd} data-testid="button-add-episode">
            <Plus size={13} /> Add Episode
          </Button>
        </div>

        <div className="glass-panel rounded-xl border border-border/50 overflow-hidden">
          {isLoading ? (
            <div className="p-4 space-y-2">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
            </div>
          ) : anime?.episodes && anime.episodes.length > 0 ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-secondary/20">
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide w-16">Ep #</th>
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide">Title</th>
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide hidden sm:table-cell">Video</th>
                  <th className="text-right p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody>
                {anime.episodes.map((ep) => {
                  const label = getVideoLabel(ep);
                  return (
                    <tr key={ep.id} className="border-b border-border/30 hover:bg-secondary/20 transition-colors" data-testid={`row-episode-${ep.id}`}>
                      <td className="p-3">
                        <span className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs">
                          {ep.episodeNumber}
                        </span>
                      </td>
                      <td className="p-3 font-medium text-foreground">{ep.title}</td>
                      <td className="p-3 hidden sm:table-cell">
                        {label ? (
                          <span className={`flex items-center gap-1 text-xs ${label.color}`}>
                            {label.icon} {label.label}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground/50">—</span>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button size="sm" variant="ghost" onClick={() => openEdit(ep)} className="h-7 w-7 p-0 text-muted-foreground hover:text-primary" data-testid={`button-edit-episode-${ep.id}`}>
                            <Pencil size={12} />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => { if (confirm("Delete this episode?")) deleteEpisode.mutate({ animeId, episodeId: ep.id }); }} className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" data-testid={`button-delete-episode-${ep.id}`}>
                            <Trash2 size={12} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>No episodes yet. Add your first episode!</p>
            </div>
          )}
        </div>

        <Dialog open={formOpen} onOpenChange={setFormOpen}>
          <DialogContent className="glass-panel border-primary/20 max-w-md">
            <DialogHeader>
              <DialogTitle>{editEpisode ? "Edit Episode" : "Add Episode"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">Episode Number *</Label>
                  <Input data-testid="input-ep-number" type="number" value={form.episodeNumber} onChange={(e) => setForm(f => ({ ...f, episodeNumber: e.target.value }))} className="bg-background/50" placeholder="1" />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-1 block">Episode Title *</Label>
                  <Input data-testid="input-ep-title" value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} className="bg-background/50" placeholder="Title" />
                </div>
              </div>

              {/* Google Drive Link */}
              <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-3">
                <Label className="text-xs font-semibold text-purple-300 mb-2 flex items-center gap-2">
                  <HardDrive size={12} /> Google Drive Link
                  <span className="text-xs text-muted-foreground font-normal ml-1">— streams inside app</span>
                </Label>
                <Input
                  data-testid="input-ep-drive"
                  value={form.driveUrl}
                  onChange={(e) => setForm(f => ({ ...f, driveUrl: e.target.value, telegramUrl: e.target.value ? "" : f.telegramUrl }))}
                  className="bg-background/50 border-purple-500/20 focus:border-purple-500/50"
                  placeholder="https://drive.google.com/file/d/..."
                />
              </div>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-border/40" />
                <span className="text-xs text-muted-foreground">OR</span>
                <div className="flex-1 h-px bg-border/40" />
              </div>

              {/* Telegram Link */}
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3">
                <Label className="text-xs font-semibold text-blue-300 mb-2 flex items-center gap-2">
                  <Send size={12} /> Telegram Link
                  <span className="text-xs text-muted-foreground font-normal ml-1">— opens in browser</span>
                </Label>
                <Input
                  data-testid="input-ep-telegram"
                  value={form.telegramUrl}
                  onChange={(e) => setForm(f => ({ ...f, telegramUrl: e.target.value, driveUrl: e.target.value ? "" : f.driveUrl }))}
                  className="bg-background/50 border-blue-500/20 focus:border-blue-500/50"
                  placeholder="https://t.me/..."
                  disabled={!!form.driveUrl.trim()}
                />
                {form.driveUrl.trim() && (
                  <p className="text-xs text-muted-foreground/50 mt-1">Clear Drive link to use Telegram</p>
                )}
              </div>

              {editEpisode && !form.driveUrl.trim() && !form.telegramUrl.trim() && (
                <p className="text-xs text-amber-400/80">⚠ Leave both empty to keep existing video</p>
              )}

              <div className="flex gap-2 pt-1">
                <Button variant="outline" onClick={() => setFormOpen(false)} className="flex-1">Cancel</Button>
                <Button
                  className="flex-1 bg-primary"
                  disabled={isSaveDisabled}
                  onClick={handleSubmit}
                  data-testid="button-save-episode"
                >
                  {(addEpisode.isPending || updateEpisode.isPending) ? "Saving..." : editEpisode ? "Update" : "Add Episode"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
