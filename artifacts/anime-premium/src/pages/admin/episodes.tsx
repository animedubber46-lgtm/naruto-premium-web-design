import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useGetAnime, useAddEpisode, useUpdateEpisode, useDeleteEpisode, getGetAnimeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, ChevronLeft } from "lucide-react";
import type { Episode } from "@workspace/api-client-react";

export default function AdminEpisodesPage() {
  const params = useParams<{ id: string }>();
  const animeId = parseInt(params.id || "0");
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editEpisode, setEditEpisode] = useState<Episode | null>(null);
  const [form, setForm] = useState({ episodeNumber: "", title: "", videoUrl: "" });

  const { data: anime, isLoading } = useGetAnime(animeId, {
    query: { enabled: !!animeId, queryKey: getGetAnimeQueryKey(animeId) },
  });

  const refetch = () => qc.invalidateQueries({ queryKey: getGetAnimeQueryKey(animeId) });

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

  const openEdit = (ep: Episode) => {
    setEditEpisode(ep);
    setForm({ episodeNumber: ep.episodeNumber.toString(), title: ep.title, videoUrl: "" });
    setFormOpen(true);
  };

  const handleSubmit = () => {
    if (editEpisode) {
      updateEpisode.mutate({
        animeId,
        episodeId: editEpisode.id,
        data: {
          episodeNumber: parseInt(form.episodeNumber) || null,
          title: form.title || null,
          videoUrl: form.videoUrl || null,
        },
      });
    } else {
      addEpisode.mutate({
        animeId,
        data: {
          episodeNumber: parseInt(form.episodeNumber),
          title: form.title,
          videoUrl: form.videoUrl,
        },
      });
    }
  };

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="max-w-4xl mx-auto px-4">
        <Button
          variant="ghost" size="sm"
          onClick={() => setLocation("/admin/anime")}
          className="mb-4 text-muted-foreground gap-1"
          data-testid="button-back-to-anime"
        >
          <ChevronLeft size={14} /> Back to Anime
        </Button>

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-foreground">
              {isLoading ? "..." : anime?.title ?? "Episodes"}
            </h1>
            <p className="text-muted-foreground text-sm">
              {anime?.episodes?.length ?? 0} episodes
            </p>
          </div>
          <Button
            size="sm" className="gap-1.5 bg-primary"
            onClick={() => { setEditEpisode(null); setForm({ episodeNumber: "", title: "", videoUrl: "" }); setFormOpen(true); }}
            data-testid="button-add-episode"
          >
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
                <tr className="border-b border-border/50">
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide w-16">Ep #</th>
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide">Title</th>
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide hidden sm:table-cell">Added</th>
                  <th className="text-right p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody>
                {anime.episodes.map((ep) => (
                  <tr key={ep.id} className="border-b border-border/30 hover:bg-secondary/20 transition-colors" data-testid={`row-episode-${ep.id}`}>
                    <td className="p-3">
                      <span className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs">
                        {ep.episodeNumber}
                      </span>
                    </td>
                    <td className="p-3 font-medium text-foreground">{ep.title}</td>
                    <td className="p-3 hidden sm:table-cell text-xs text-muted-foreground">
                      {new Date(ep.createdAt).toLocaleDateString()}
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
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>No episodes yet. Add your first episode!</p>
            </div>
          )}
        </div>

        <Dialog open={formOpen} onOpenChange={setFormOpen}>
          <DialogContent className="glass-panel border-primary/20">
            <DialogHeader>
              <DialogTitle>{editEpisode ? "Edit Episode" : "Add Episode"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Episode Number *</Label>
                <Input data-testid="input-ep-number" type="number" value={form.episodeNumber} onChange={(e) => setForm(f => ({ ...f, episodeNumber: e.target.value }))} className="bg-background/50" placeholder="1" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Episode Title *</Label>
                <Input data-testid="input-ep-title" value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} className="bg-background/50" placeholder="Episode title" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">
                  {editEpisode ? "New Video URL (leave blank to keep current)" : "Video URL *"}
                </Label>
                <Input data-testid="input-ep-video" value={form.videoUrl} onChange={(e) => setForm(f => ({ ...f, videoUrl: e.target.value }))} className="bg-background/50" placeholder="https://..." type="url" />
              </div>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setFormOpen(false)} className="flex-1">Cancel</Button>
                <Button
                  className="flex-1 bg-primary"
                  disabled={addEpisode.isPending || updateEpisode.isPending || !form.episodeNumber || !form.title || (!editEpisode && !form.videoUrl)}
                  onClick={handleSubmit}
                  data-testid="button-save-episode"
                >
                  {(addEpisode.isPending || updateEpisode.isPending) ? "Saving..." : (editEpisode ? "Update" : "Add Episode")}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
