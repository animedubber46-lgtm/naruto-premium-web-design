import { useGetSolveLinks, getGetSolveLinksQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ExternalLink, Globe, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SolveLinkPage() {
  const { data: links = [], isLoading, error } = useGetSolveLinks({
    query: { queryKey: getGetSolveLinksQueryKey(), retry: false },
  });

  const errMsg = (error as any)?.data?.error || (error as any)?.message;
  const isBlocked = (error as any)?.status === 403;

  if (isBlocked || (errMsg && errMsg.includes("region"))) {
    return (
      <div className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="glass-panel rounded-2xl p-10 max-w-md mx-4 text-center border border-destructive/20">
          <Lock size={48} className="text-destructive mx-auto mb-4" />
          <h1 className="text-xl font-black text-foreground mb-3">Region Restricted</h1>
          <p className="text-muted-foreground">
            Solve Link is not available in your region.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="max-w-4xl mx-auto px-4">
        <div className="mb-8 flex items-center gap-3">
          <Globe size={24} className="text-primary" />
          <div>
            <h1 className="text-2xl font-black text-foreground">Solve Link</h1>
            <p className="text-muted-foreground text-sm">Exclusive posts for international users</p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
        ) : links.length > 0 ? (
          <div className="grid gap-4">
            {links.map((link) => (
              <div
                key={link.id}
                className="glass-panel rounded-xl border border-border/50 hover-neon overflow-hidden"
                data-testid={`card-solve-link-${link.id}`}
              >
                <div className="flex gap-4 p-4">
                  {link.imageUrl && (
                    <div className="w-24 h-24 rounded-lg overflow-hidden bg-secondary flex-shrink-0">
                      <img src={link.imageUrl} alt={link.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h2 className="font-bold text-foreground mb-1 truncate">{link.title}</h2>
                    {link.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{link.description}</p>
                    )}
                    <a href={link.shortenerUrl} target="_blank" rel="noopener noreferrer">
                      <Button size="sm" className="gap-1.5 bg-primary hover:bg-primary/90" data-testid={`button-solve-link-${link.id}`}>
                        <ExternalLink size={13} /> Open Link
                      </Button>
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-muted-foreground">
            <Globe size={48} className="mx-auto mb-4 opacity-30" />
            <p className="text-lg font-semibold">No posts yet</p>
            <p className="text-sm mt-1">Check back soon for new content</p>
          </div>
        )}
      </div>
    </div>
  );
}
