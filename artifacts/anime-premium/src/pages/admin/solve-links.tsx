import { useState } from "react";
import { useListSolveLinks, useCreateSolveLink, useUpdateSolveLink, useDeleteSolveLink, getListSolveLinksQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Globe, Plus, Pencil, Trash2, ExternalLink } from "lucide-react";
import type { SolveLink } from "@workspace/api-client-react";

interface FormData { title: string; description: string; imageUrl: string; shortenerUrl: string; }
const defaultForm: FormData = { title: "", description: "", imageUrl: "", shortenerUrl: "" };

export default function AdminSolveLinksPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editLink, setEditLink] = useState<SolveLink | null>(null);
  const [form, setForm] = useState<FormData>(defaultForm);

  const { data: links = [], isLoading } = useListSolveLinks({ query: { queryKey: getListSolveLinksQueryKey() } });
  const refetch = () => qc.invalidateQueries({ queryKey: getListSolveLinksQueryKey() });

  const createLink = useCreateSolveLink({
    mutation: {
      onSuccess: () => { toast({ title: "Solve link added" }); setFormOpen(false); setForm(defaultForm); refetch(); },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const updateLink = useUpdateSolveLink({
    mutation: {
      onSuccess: () => { toast({ title: "Link updated" }); setFormOpen(false); setEditLink(null); refetch(); },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const deleteLink = useDeleteSolveLink({
    mutation: {
      onSuccess: () => { toast({ title: "Link deleted" }); refetch(); },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const openEdit = (link: SolveLink) => {
    setEditLink(link);
    setForm({ title: link.title, description: link.description ?? "", imageUrl: link.imageUrl ?? "", shortenerUrl: link.shortenerUrl });
    setFormOpen(true);
  };

  const handleSubmit = () => {
    const payload = { title: form.title, description: form.description || null, imageUrl: form.imageUrl || null, shortenerUrl: form.shortenerUrl };
    if (editLink) {
      updateLink.mutate({ linkId: editLink.id, data: payload });
    } else {
      createLink.mutate({ data: payload });
    }
  };

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black flex items-center gap-2"><Globe size={20} className="text-primary" /> Solve Links</h1>
            <p className="text-muted-foreground text-sm">Geo-gated posts for non-India users</p>
          </div>
          <Button size="sm" className="gap-1.5 bg-primary" onClick={() => { setEditLink(null); setForm(defaultForm); setFormOpen(true); }} data-testid="button-add-solve-link">
            <Plus size={13} /> Add Post
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
        ) : links.length > 0 ? (
          <div className="space-y-3">
            {links.map((link) => (
              <div key={link.id} className="glass-panel rounded-xl p-4 border border-border/50 hover-neon flex items-start gap-4" data-testid={`row-solve-link-${link.id}`}>
                {link.imageUrl && (
                  <img src={link.imageUrl} alt={link.title} className="w-16 h-16 rounded-lg object-cover flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-foreground">{link.title}</p>
                  {link.description && <p className="text-sm text-muted-foreground mt-0.5 line-clamp-1">{link.description}</p>}
                  <a href={link.shortenerUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1 mt-1">
                    <ExternalLink size={10} /> {link.shortenerUrl}
                  </a>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(link)} className="h-7 w-7 p-0 text-muted-foreground hover:text-primary" data-testid={`button-edit-link-${link.id}`}>
                    <Pencil size={12} />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { if (confirm("Delete?")) deleteLink.mutate({ linkId: link.id }); }} className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" data-testid={`button-delete-link-${link.id}`}>
                    <Trash2 size={12} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <Globe size={40} className="mx-auto mb-3 opacity-30" />
            <p>No solve links yet</p>
          </div>
        )}

        <Dialog open={formOpen} onOpenChange={setFormOpen}>
          <DialogContent className="glass-panel border-primary/20">
            <DialogHeader>
              <DialogTitle>{editLink ? "Edit Post" : "Add Solve Link Post"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Title *</Label>
                <Input data-testid="input-link-title" value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} className="bg-background/50" placeholder="Post title" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Description</Label>
                <Input data-testid="input-link-desc" value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} className="bg-background/50" placeholder="Optional description" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Image URL</Label>
                <Input data-testid="input-link-image" value={form.imageUrl} onChange={(e) => setForm(f => ({ ...f, imageUrl: e.target.value }))} className="bg-background/50" placeholder="https://..." />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">Shortener URL *</Label>
                <Input data-testid="input-link-url" value={form.shortenerUrl} onChange={(e) => setForm(f => ({ ...f, shortenerUrl: e.target.value }))} className="bg-background/50" placeholder="https://shortlink.com/abc" />
              </div>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setFormOpen(false)} className="flex-1">Cancel</Button>
                <Button
                  className="flex-1 bg-primary"
                  disabled={createLink.isPending || updateLink.isPending || !form.title || !form.shortenerUrl}
                  onClick={handleSubmit}
                  data-testid="button-save-link"
                >
                  {(createLink.isPending || updateLink.isPending) ? "Saving..." : (editLink ? "Update" : "Add Post")}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
