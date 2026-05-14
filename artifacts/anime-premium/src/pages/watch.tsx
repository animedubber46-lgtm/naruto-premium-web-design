import { useParams, useLocation, Link } from "wouter";
import { useGetStreamToken, useGetAnime, useSaveWatchProgress, getGetStreamTokenQueryKey, getGetAnimeQueryKey } from "@workspace/api-client-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, Lock, Play, ChevronRight } from "lucide-react";

export default function WatchPage() {
  const params = useParams<{ animeId: string; episodeId: string }>();
  const animeId = parseInt(params.animeId || "0");
  const episodeId = parseInt(params.episodeId || "0");
  const [, setLocation] = useLocation();
  const containerRef = useRef<HTMLDivElement>(null);

  const { data: anime } = useGetAnime(animeId, {
    query: { enabled: !!animeId, queryKey: getGetAnimeQueryKey(animeId) },
  });

  const { data: streamData, isLoading, error } = useGetStreamToken(animeId, episodeId, {
    query: { enabled: !!animeId && !!episodeId, queryKey: getGetStreamTokenQueryKey(animeId, episodeId) },
  });

  const saveProgress = useSaveWatchProgress();

  // Link protection — disable right-click, inspector shortcuts, text selection
  useEffect(() => {
    const prevent = (e: Event) => e.preventDefault();
    const preventKey = (e: KeyboardEvent) => {
      // Block F12, Ctrl+U, Ctrl+C, Ctrl+Shift+I/J/C
      if (
        e.key === "F12" ||
        (e.ctrlKey && ["u", "U", "c", "C"].includes(e.key)) ||
        (e.ctrlKey && e.shiftKey && ["i", "I", "j", "J", "c", "C"].includes(e.key))
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener("contextmenu", prevent);
    document.addEventListener("keydown", preventKey);
    document.addEventListener("dragstart", prevent);

    return () => {
      document.removeEventListener("contextmenu", prevent);
      document.removeEventListener("keydown", preventKey);
      document.removeEventListener("dragstart", prevent);
    };
  }, []);

  // Save progress every 30s
  useEffect(() => {
    if (!streamData) return;
    const interval = setInterval(() => {
      saveProgress.mutate({ data: { animeId, episodeId, progressSeconds: 30 } });
    }, 30000);
    return () => clearInterval(interval);
  }, [streamData, animeId, episodeId]);

  const currentEpisode = anime?.episodes?.find((e) => e.id === episodeId);
  const currentIndex = anime?.episodes?.findIndex((e) => e.id === episodeId) ?? -1;
  const prevEpisode = currentIndex > 0 ? anime?.episodes?.[currentIndex - 1] : null;
  const nextEpisode = currentIndex >= 0 && anime?.episodes ? anime.episodes[currentIndex + 1] : null;

  const errMsg = (error as any)?.data?.error || (error as any)?.message;

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-background pt-16 pb-8 select-none"
      style={{ userSelect: "none", WebkitUserSelect: "none" }}
    >
      <div className="max-w-5xl mx-auto px-4">
        {/* Back button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation(`/anime/${animeId}`)}
          className="mt-4 mb-4 text-muted-foreground gap-1"
          data-testid="button-back-to-anime"
        >
          <ChevronLeft size={15} /> {anime?.title ?? "Back"}
        </Button>

        {/* Episode title */}
        {currentEpisode && (
          <div className="mb-4">
            <p className="text-muted-foreground text-sm">Episode {currentEpisode.episodeNumber}</p>
            <h1 className="text-lg font-bold text-foreground">{currentEpisode.title}</h1>
          </div>
        )}

        {/* Player area */}
        <div className="aspect-video bg-black rounded-2xl overflow-hidden border border-primary/20 relative mb-6">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black">
              <div className="text-center">
                <div className="w-12 h-12 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">Loading stream...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/90">
              <div className="text-center max-w-sm px-6">
                <Lock size={40} className="text-destructive mx-auto mb-3" />
                <p className="text-foreground font-semibold mb-1">
                  {errMsg?.includes("device") ? "Account already active on another device." : errMsg || "Unable to load stream"}
                </p>
                {errMsg?.includes("Premium") && (
                  <Link href="/premium">
                    <Button className="mt-4 bg-primary" data-testid="button-upgrade-premium">
                      Upgrade to Premium
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          )}

          {streamData && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-primary/5 to-black">
              <div className="p-4 rounded-full bg-primary/20 border border-primary/40 mb-4">
                <Play size={32} className="text-primary fill-primary" />
              </div>
              <p className="text-sm text-muted-foreground">Stream token valid until</p>
              <p className="text-xs text-primary font-mono mt-1">
                {new Date(streamData.expiresAt).toLocaleTimeString()}
              </p>
              <p className="text-xs text-muted-foreground mt-4 max-w-xs text-center">
                Video player integration ready. Connect your CDN or streaming source in the admin panel.
              </p>
              <div className="mt-3 px-3 py-1.5 bg-green-500/10 border border-green-500/30 rounded-lg">
                <p className="text-xs text-green-400 font-mono">TOKEN: {streamData.token.substring(0, 20)}...</p>
              </div>
            </div>
          )}
        </div>

        {/* Episode navigation */}
        <div className="flex items-center justify-between">
          {prevEpisode ? (
            <Link href={`/watch/${animeId}/${prevEpisode.id}`}>
              <Button variant="outline" size="sm" className="gap-1 border-border/70" data-testid="button-prev-episode">
                <ChevronLeft size={14} /> Ep {prevEpisode.episodeNumber}
              </Button>
            </Link>
          ) : <div />}

          {nextEpisode ? (
            <Link href={`/watch/${animeId}/${nextEpisode.id}`}>
              <Button size="sm" className="gap-1 bg-primary hover:bg-primary/90" data-testid="button-next-episode">
                Ep {nextEpisode.episodeNumber} <ChevronRight size={14} />
              </Button>
            </Link>
          ) : <div />}
        </div>

        {/* Episode list */}
        {anime?.episodes && anime.episodes.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm font-bold text-muted-foreground mb-3 uppercase tracking-wide">All Episodes</h2>
            <div className="grid gap-1.5">
              {anime.episodes.map((ep) => (
                <Link key={ep.id} href={`/watch/${animeId}/${ep.id}`}>
                  <div
                    className={`flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-all ${ep.id === episodeId
                      ? "bg-primary/20 border border-primary/40"
                      : "hover:bg-secondary/50 border border-transparent"
                      }`}
                    data-testid={`button-episode-${ep.id}`}
                  >
                    <span className={`w-7 h-7 rounded flex items-center justify-center text-xs font-bold flex-shrink-0 ${ep.id === episodeId ? "bg-primary text-white" : "bg-secondary text-muted-foreground"}`}>
                      {ep.episodeNumber}
                    </span>
                    <span className={`text-sm truncate ${ep.id === episodeId ? "text-primary font-semibold" : "text-foreground/80"}`}>
                      {ep.title}
                    </span>
                    {ep.id === episodeId && <Play size={12} className="text-primary flex-shrink-0 fill-primary" />}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
