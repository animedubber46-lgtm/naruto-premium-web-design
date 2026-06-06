import { useState, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useGetAnime, useAddEpisode, useUpdateEpisode, useDeleteEpisode, getGetAnimeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, ChevronLeft, Upload, CheckCircle, Loader, Film, Link2 } from "lucide-react";
import type { Episode } from "@workspace/api-client-react";

// ── Video Upload Hook ──────────────────────────────────────────────────────────
function useVideoUpload(onSuccess: (objectPath: string) => void) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const { toast } = useToast();

  const uploadFile = async (file: File) => {
    if (!file.type.startsWith("video/")) {
      toast({ title: "Invalid file", description: "Please select a video file", variant: "destructive" });
      return;
    }

    setUploading(true);
    setProgress(5);

    try {
      const token = localStorage.getItem("authToken");
      // Step 1: Request presigned URL
      const metaRes = await fetch("/api/storage/uploads/request-url", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
      });
      if (!metaRes.ok) throw new Error("Failed to get upload URL");
      const { uploadURL, objectPath } = await metaRes.json();

      setProgress(20);

      // Step 2: Upload directly to GCS with progress tracking
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.upload.addEventListener("progress", (e) => {
          if (e.lengthComputable) {
            setProgress(20 + Math.round((e.loaded / e.total) * 75));
          }
        });
        xhr.addEventListener("load", () => xhr.status < 400 ? resolve() : reject(new Error("Upload failed")));
        xhr.addEventListener("error", () => reject(new Error("Upload failed")));
        xhr.open("PUT", uploadURL);
        xhr.setRequestHeader("Content-Type", file.type);
        xhr.send(file);
      });

      setProgress(100);
      setUploadedName(file.name);
      onSuccess(objectPath);
      toast({ title: "Video uploaded!", description: file.name });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
      setProgress(0);
      setUploadedName(null);
    } finally {
      setUploading(false);
    }
  };

  return { uploadFile, uploading, progress, uploadedName };
}

export default function AdminEpisodesPage() {
  const params = useParams<{ id: string }>();
  const animeId = parseInt(params.id || "0");
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editEpisode, setEditEpisode] = useState<Episode | null>(null);
  const [form, setForm] = useState({ episodeNumber: "", title: "", telegramUrl: "", videoObjectPath: "" });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: anime, isLoading } = useGetAnime(animeId, {
    query: { enabled: !!animeId, queryKey: getGetAnimeQueryKey(animeId) },
  });

  const refetch = () => qc.invalidateQueries({ queryKey: getGetAnimeQueryKey(animeId) });

  const { uploadFile, uploading, progress, uploadedName } = useVideoUpload((objectPath) => {
    setForm(f => ({ ...f, videoObjectPath: objectPath }));
  });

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
    setForm({ episodeNumber: "", title: "", telegramUrl: "", videoObjectPath: "" });
    setFormOpen(true);
  };

  const openEdit = (ep: Episode) => {
    setEditEpisode(ep);
    // If existing videoUrl is an object path, keep it; otherwise it's a legacy/telegram url
    const isObject = ep.videoUrl?.startsWith("/objects/");
    setForm({
      episodeNumber: ep.episodeNumber.toString(),
      title: ep.title,
      telegramUrl: isObject ? "" : (ep.videoUrl ?? ""),
      videoObjectPath: isObject ? (ep.videoUrl ?? "") : "",
    });
    setFormOpen(true);
  };

  const handleSubmit = () => {
    // videoUrl priority: uploaded object path > telegram link
    const videoUrl = form.videoObjectPath || form.telegramUrl || null;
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
        data: { episodeNumber: parseInt(form.episodeNumber), title: form.title, videoUrl: videoUrl ?? "" },
      });
    }
  };

  const isSubmitDisabled = addEpisode.isPending || updateEpisode.isPending || uploading ||
    !form.episodeNumber || !form.title || (!editEpisode && !form.videoObjectPath && !form.telegramUrl);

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
                  const isUploaded = ep.videoUrl?.startsWith("/objects/");
                  return (
                    <tr key={ep.id} className="border-b border-border/30 hover:bg-secondary/20 transition-colors" data-testid={`row-episode-${ep.id}`}>
                      <td className="p-3">
                        <span className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs">
                          {ep.episodeNumber}
                        </span>
                      </td>
                      <td className="p-3 font-medium text-foreground">{ep.title}</td>
                      <td className="p-3 hidden sm:table-cell">
                        {ep.videoUrl ? (
                          isUploaded
                            ? <span className="flex items-center gap-1 text-xs text-green-400"><Film size={11} /> Uploaded</span>
                            : <span className="flex items-center gap-1 text-xs text-blue-400"><Link2 size={11} /> Link</span>
                        ) : (
                          <span className="text-xs text-muted-foreground">No video</span>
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

        {/* Add / Edit Dialog */}
        <Dialog open={formOpen} onOpenChange={(o) => { if (!uploading) setFormOpen(o); }}>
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

              {/* Video Upload Section */}
              <div className="rounded-xl border border-dashed border-primary/30 bg-primary/5 p-4">
                <p className="text-xs font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Film size={13} className="text-primary" /> Upload Video File
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadFile(f); }}
                />

                {uploading ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader size={12} className="animate-spin text-primary" />
                      <span>Uploading... {progress}%</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-1.5">
                      <div className="bg-primary h-1.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                ) : form.videoObjectPath ? (
                  <div className="flex items-center gap-2">
                    <CheckCircle size={14} className="text-green-400" />
                    <span className="text-xs text-green-400 flex-1 truncate">{uploadedName ?? "Video uploaded"}</span>
                    <button onClick={() => { setForm(f => ({ ...f, videoObjectPath: "" })); if (fileInputRef.current) fileInputRef.current.value = ""; }} className="text-xs text-muted-foreground hover:text-destructive transition-colors">Remove</button>
                  </div>
                ) : (
                  <Button type="button" variant="outline" size="sm" className="w-full gap-2 border-primary/40 text-primary hover:bg-primary/10" onClick={() => fileInputRef.current?.click()}>
                    <Upload size={13} /> Choose Video File
                  </Button>
                )}
              </div>

              {/* OR divider */}
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-border/50" />
                <span className="text-xs text-muted-foreground">OR</span>
                <div className="flex-1 h-px bg-border/50" />
              </div>

              {/* Telegram / External Link */}
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block flex items-center gap-1">
                  <Link2 size={11} /> Telegram / External Link
                  <span className="ml-1 text-muted-foreground/60">(for Telegram watchers)</span>
                </Label>
                <Input
                  data-testid="input-ep-telegram"
                  value={form.telegramUrl}
                  onChange={(e) => setForm(f => ({ ...f, telegramUrl: e.target.value }))}
                  className="bg-background/50"
                  placeholder="https://t.me/... or any link"
                  disabled={!!form.videoObjectPath}
                />
                {form.videoObjectPath && (
                  <p className="text-xs text-muted-foreground/60 mt-1">Disabled — video file takes priority</p>
                )}
              </div>

              {editEpisode && !form.videoObjectPath && !form.telegramUrl && (
                <p className="text-xs text-amber-400/80 flex items-center gap-1">
                  ⚠ Leave both empty to keep the current video
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <Button variant="outline" onClick={() => setFormOpen(false)} className="flex-1" disabled={uploading}>Cancel</Button>
                <Button
                  className="flex-1 bg-primary"
                  disabled={isSubmitDisabled}
                  onClick={handleSubmit}
                  data-testid="button-save-episode"
                >
                  {(addEpisode.isPending || updateEpisode.isPending) ? "Saving..." : uploading ? "Uploading..." : editEpisode ? "Update" : "Add Episode"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
