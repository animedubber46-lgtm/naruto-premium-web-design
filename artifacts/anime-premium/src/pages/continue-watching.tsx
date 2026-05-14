import { useGetContinueWatching, getGetContinueWatchingQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Play, Clock } from "lucide-react";

export default function ContinueWatchingPage() {
  const { data: progress = [], isLoading } = useGetContinueWatching({
    query: { queryKey: getGetContinueWatchingQueryKey() },
  });

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-foreground mb-1 flex items-center gap-2">
            <Play size={22} className="text-primary fill-primary" /> Continue Watching
          </h1>
          <p className="text-muted-foreground text-sm">{progress.length} titles in progress</p>
        </div>

        {isLoading ? (
          <div className="grid gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        ) : progress.length > 0 ? (
          <div className="grid gap-3">
            {progress.map((item) => (
              <div
                key={`${item.animeId}-${item.episodeId}`}
                className="glass-panel rounded-xl p-4 border border-border/50 hover-neon flex items-center gap-4"
                data-testid={`card-progress-${item.animeId}`}
              >
                {/* Cover */}
                <div className="w-16 h-20 rounded-lg overflow-hidden bg-secondary flex-shrink-0">
                  {item.animeCover ? (
                    <img src={item.animeCover} alt={item.animeTitle} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Play size={16} className="text-muted-foreground" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-foreground truncate">{item.animeTitle}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Episode {item.episodeNumber}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Clock size={11} className="text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      {formatTime(item.progressSeconds ?? 0)} watched
                    </span>
                  </div>
                </div>

                {/* Continue button */}
                <Link href={`/watch/${item.animeId}/${item.episodeId ?? 0}`}>
                  <Button size="sm" className="bg-primary hover:bg-primary/90 gap-1.5 flex-shrink-0" data-testid={`button-continue-${item.animeId}`}>
                    <Play size={12} className="fill-white" /> Continue
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-muted-foreground">
            <Clock size={48} className="mx-auto mb-4 opacity-30" />
            <p className="text-lg font-semibold">Nothing in progress</p>
            <p className="text-sm mt-1">Start watching anime and come back to pick up where you left off</p>
          </div>
        )}
      </div>
    </div>
  );
}
