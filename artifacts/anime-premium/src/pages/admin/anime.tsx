import { useState } from "react";
import {
  useListAnime, useCreateAnime, useUpdateAnime, useDeleteAnime,
  getListAnimeQueryKey, getGetFeaturedAnimeQueryKey, getGetRecentAnimeQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Tv, Plus, Pencil, Trash2, Play } from "lucide-react";
import type { Anime } from "@workspace/api-client-react";

interface AnimeFormData {
  title: string;
  description: string;
  coverImage: string;
  genres: string;
  releaseYear: string;
  status: "ongoing" | "completed";
  isFeatured: boolean;
}

const defaultForm: AnimeFormData = {
  title: "", description: "", coverImage: "", genres: "", releaseYear: "",
  status: "ongoing", isFeatured: false,
};

export default function AdminAnimePage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editAnime, setEditAnime] = useState<Anime | null>(null);
  const [form, setForm] = useState<AnimeFormData>(defaultForm);

  const { data, isLoading } = useListAnime(
    { page, limit: 20 },
    { query: { queryKey: getListAnimeQueryKey({ page, limit: 20 }) } }
  );

  const refetch = () => {
    qc.invalidateQueries({ queryKey: ["listAnime"] });
    qc.invalidateQueries({ queryKey: getGetFeaturedAnimeQueryKey() });
    qc.invalidateQueries({ queryKey: getGetRecentAnimeQueryKey() });
  };

  const createAnime = useCreateAnime({
    mutation: {
      onSuccess: () => { toast({ title: "Anime added" }); setFormOpen(false); setForm(defaultForm); refetch(); },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const updateAnime = useUpdateAnime({
    mutation: {
      onSuccess: () => { toast({ title: "Anime updated" }); setFormOpen(false); setEditAnime(null); refetch(); },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const deleteAnime = useDeleteAnime({
    mutation: {
      onSuccess: () => { toast({ title: "Anime deleted" }); refetch(); },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const openEdit = (anime: Anime) => {
    setEditAnime(anime);
    setForm({
      title: anime.title,
      description: anime.description ?? "",
      coverImage: anime.coverImage ?? "",
      genres: (anime.genres ?? []).join(", "),
      releaseYear: anime.releaseYear?.toString() ?? "",
      status: (anime.status ?? "ongoing") as "ongoing" | "completed",
      isFeatured: anime.isFeatured ?? false,
    });
    setFormOpen(true);
  };

  const handleSubmit = () => {
    const payload = {
      title: form.title,
      description: form.description || null,
      coverImage: form.coverImage || null,
      genres: form.genres.split(",").map((g) => g.trim()).filter(Boolean),
      releaseYear: form.releaseYear ? parseInt(form.releaseYear) : null,
      status: form.status,
      isFeatured: form.isFeatured,
    };

    if (editAnime) {
      updateAnime.mutate({ animeId: editAnime.id, data: payload });
    } else {
      createAnime.mutate({ data: payload });
    }
  };

  const anime = data?.anime ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black flex items-center gap-2">
              <Tv size={20} className="text-primary" /> Anime Manager
            </h1>
            <p className="text-muted-foreground text-sm">{total} titles</p>
          </div>
          <Button size="sm" className="gap-1.5 bg-primary" onClick={() => { setEditAnime(null); setForm(defaultForm); setFormOpen(true); }} data-testid="button-add-anime">
            <Plus size={13} /> Add Anime
          </Button>
        </div>

        <div className="glass-panel rounded-xl border border-border/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide">Title</th>
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide hidden md:table-cell">Status</th>
                  <th className="text-left p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide hidden md:table-cell">Episodes</th>
                  <th className="text-right p-3 text-xs text-muted-foreground font-semibold uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="border-b border-border/30">
                        <td className="p-3"><Skeleton className="h-4 w-40" /></td>
                        <td className="p-3 hidden md:table-cell"><Skeleton className="h-4 w-20" /></td>
                        <td className="p-3 hidden md:table-cell"><Skeleton className="h-4 w-10" /></td>
                        <td className="p-3"><Skeleton className="h-4 w-24 ml-auto" /></td>
                      </tr>
                    ))
                  : anime.map((a) => (
                      <tr key={a.id} className="border-b border-border/30 hover:bg-secondary/20 transition-colors" data-testid={`row-anime-${a.id}`}>
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            {a.coverImage && (
                              <img src={a.coverImage} alt={a.title} className="w-8 h-10 object-cover rounded flex-shrink-0" />
                            )}
                            <div>
                              <p className="font-semibold text-foreground truncate max-w-[200px]">{a.title}</p>
                              {a.isFeatured && <Badge className="text-xs bg-primary/20 text-primary border-primary/30 py-0 px-1.5">Featured</Badge>}
                            </div>
                          </div>
                        </td>
                        <td className="p-3 hidden md:table-cell">
                          <Badge variant="outline" className={a.status === "ongoing" ? "border-green-500/50 text-green-400" : "border-blue-500/50 text-blue-400"}>
                            {a.status}
                          </Badge>
                        </td>
                        <td className="p-3 hidden md:table-cell text-muted-foreground">{a.episodeCount}</td>
                        <td className="p-3">
                          <div className="flex items-center justify-end gap-1">
                            <Link href={`/admin/anime/${a.id}/episodes`}>
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-muted-foreground hover:text-green-400" data-testid={`button-episodes-${a.id}`} title="Manage episodes">
                                <Play size={13} />
                              </Button>
                            </Link>
                            <Button size="sm" variant="ghost" onClick={() => openEdit(a)} className="h-7 w-7 p-0 text-muted-foreground hover:text-primary" data-testid={`button-edit-anime-${a.id}`}>
                              <Pencil size={13} />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => { if (confirm("Delete this anime?")) deleteAnime.mutate({ animeId: a.id }); }} className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" data-testid={`button-delete-anime-${a.id}`}>
                              <Trash2 size={13} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-3 border-t border-border/50">
              <span className="text-xs text-muted-foreground">Page {page} of {totalPages}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page <= 1}>←</Button>
                <Button size="sm" variant="outline" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>→</Button>
              </div>
            </div>
          )}
        </div>

        {/* Add/Edit Dialog */}
        <Dialog open={formOpen} onOpenChange={setFormOpen}>
          <DialogContent className="glass-panel border-primary/20 max-w-lg">
            <DialogHeader>
              <DialogTitle>{editAnime ? "Edit Anime" : "Add New Anime"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2 max-h-[70vh] overflow-y-auto pr-1">
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Title *</Label>
                <Input data-testid="input-anime-title" value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} className="bg-background/50" placeholder="Anime title" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Description</Label>
                <textarea
                  data-testid="input-anime-description"
                  value={form.description}
                  onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-background/50 border border-border/70 rounded-lg resize-none focus:outline-none focus:border-primary/70 transition-colors"
                  rows={3}
                  placeholder="Description..."
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Cover Image URL</Label>
                <Input data-testid="input-anime-cover" value={form.coverImage} onChange={(e) => setForm(f => ({ ...f, coverImage: e.target.value }))} className="bg-background/50" placeholder="https://..." />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Genres (comma separated)</Label>
                <Input data-testid="input-anime-genres" value={form.genres} onChange={(e) => setForm(f => ({ ...f, genres: e.target.value }))} className="bg-background/50" placeholder="Action, Fantasy, Drama" />
              </div>
              <div className="flex gap-3">
                <div className="flex-1">
                  <Label className="text-xs text-muted-foreground mb-1 block">Release Year</Label>
                  <Input data-testid="input-anime-year" type="number" value={form.releaseYear} onChange={(e) => setForm(f => ({ ...f, releaseYear: e.target.value }))} className="bg-background/50" placeholder="2024" />
                </div>
                <div className="flex-1">
                  <Label className="text-xs text-muted-foreground mb-1 block">Status</Label>
                  <Select value={form.status} onValueChange={(v: "ongoing" | "completed") => setForm(f => ({ ...f, status: v }))}>
                    <SelectTrigger className="bg-background/50" data-testid="select-anime-status"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ongoing">Ongoing</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  id="featured"
                  checked={form.isFeatured}
                  onCheckedChange={(v) => setForm(f => ({ ...f, isFeatured: v }))}
                  data-testid="switch-featured"
                />
                <Label htmlFor="featured" className="text-sm cursor-pointer">Featured (shown in hero carousel)</Label>
              </div>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setFormOpen(false)} className="flex-1">Cancel</Button>
                <Button
                  className="flex-1 bg-primary"
                  disabled={createAnime.isPending || updateAnime.isPending || !form.title}
                  onClick={handleSubmit}
                  data-testid="button-save-anime"
                >
                  {(createAnime.isPending || updateAnime.isPending) ? "Saving..." : (editAnime ? "Update" : "Add Anime")}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
