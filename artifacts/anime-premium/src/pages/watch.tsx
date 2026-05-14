import { useParams, useLocation, Link } from "wouter";
import { useGetStreamToken, useGetAnime, useSaveWatchProgress, getGetStreamTokenQueryKey, getGetAnimeQueryKey } from "@workspace/api-client-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, Lock, Play, ChevronRight, ExternalLink } from "lucide-react";

export default function WatchPage() {
  const params = useParams<{ animeId: string; episodeId: string }>();
  const animeId = parseInt(params.animeId || "0");
  const episodeId = parseInt(params.episodeId || "0");
  const [, setLocation] = useLocation();
  const hasRedirected = useRef(false);

  const { data: anime } = useGetAnime(animeId, {
    query: { enabled: !!animeId, queryKey: getGetAnimeQueryKey(animeId) },
  });

  const { data: streamData, isLoading, error } = useGetStreamToken(animeId, episodeId, {
    query: { enabled: !!animeId && !!episodeId, queryKey: getGetStreamTokenQueryKey(animeId, episodeId) },
  });

  const saveProgress = useSaveWatchProgress();

  // Redirect to video URL as soon as stream token arrives
  useEffect(() => {
    if (streamData?.videoUrl && !hasRedirected.current) {
      hasRedirected.current = true;
      // Save initial progress
      saveProgress.mutate({ data: { animeId, episodeId, progressSeconds: 0 } });
      // Open the video URL in a new tab
      window.open(streamData.videoUrl, "_blank", "noopener,noreferrer");
    }
  }, [streamData]);

  // Link protection — disable right-click, inspector shortcuts
  useEffect(() => {
    const prevent = (e: Event) => e.preventDefault();
    const preventKey = (e: KeyboardEvent) => {
      if (
        e.key === "F12" ||
        (e.ctrlKey && ["u", "U"].includes(e.key)) ||
        (e.ctrlKey && e.shiftKey && ["i", "I", "j", "J", "c", "C"].includes(e.key))
      ) {
        e.preventDefault();
      }
    };
    document.addEventListener("contextmenu", prevent);
    document.addEventListener("keydown", preventKey);
    return () => {
      document.removeEventListener("contextmenu", prevent);
      document.removeEventListener("keydown", preventKey);
    };
  }, []);

  const currentEpisode = anime?.episodes?.find((e) => e.id === episodeId);
  const currentIndex = anime?.episodes?.findIndex((e) => e.id === episodeId) ?? -1;
  const prevEpisode = currentIndex > 0 ? anime?.episodes?.[currentIndex - 1] : null;
  const nextEpisode = currentIndex >= 0 && anime?.episodes ? anime.episodes[currentIndex + 1] : null;
  const errMsg = (error as any)?.data?.error || (error as any)?.message;

  return (
    <div
      className="min-h-screen bg-background pt-16 pb-8 select-none"
      style={{ userSelect: "none", WebkitUserSelect: "none" }}
    >
      <div className="max-w-3xl mx-auto px-4">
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
          <div className="mb-6">
            <p className="text-muted-foreground text-sm">Episode {currentEpisode.episodeNumber}</p>
            <h1 className="text-xl font-bold text-foreground">{currentEpisode.title}</h1>
          </div>
        )}

        {/* Status card */}
        <div className="glass-panel rounded-2xl border border-primary/20 overflow-hidden mb-6">
          <div className="p-10 flex flex-col items-center justify-center text-center min-h-[260px]">
            {isLoading && (
              <>
                <div className="w-12 h-12 border-2 border-primary/30 border-t-primary rounded-full animate-spin mb-4" />
                <p className="text-muted-foreground">Verifying access & loading episode...</p>
              </>
            )}

            {error && (
              <>
                <Lock size={40} className="text-destructive mb-4" />
                <p className="text-foreground font-semibold mb-2">
                  {errMsg?.includes("device")
                    ? "Account already active on another device."
                    : errMsg?.includes("Premium")
                    ? "Premium subscription required."
                    : errMsg || "Unable to load stream"}
                </p>
                {errMsg?.includes("Premium") && (
                  <Link href="/premium">
                    <Button className="mt-3 bg-primary" data-testid="button-upgrade-premium">
                      Upgrade to Premium
                    </Button>
                  </Link>
                )}
              </>
            )}

            {streamData && !error && (
              <>
                <div className="p-4 rounded-full bg-primary/20 border border-primary/40 mb-4">
                  <ExternalLink size={28} className="text-primary" />
                </div>
                <p className="text-foreground font-semibold mb-1">Episode opening in new tab...</p>
                <p className="text-muted-foreground text-sm mb-4">
                  If it didn't open automatically, click the button below.
                </p>
                <a
                  href={streamData.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="button-open-video"
                >
                  <Button className="bg-primary hover:bg-primary/90 gap-2 neon-border">
                    <ExternalLink size={15} /> Open Episode
                  </Button>
                </a>
              </>
            )}
          </div>
        </div>

        {/* Episode navigation */}
        <div className="flex items-center justify-between mb-8">
          {prevEpisode ? (
            <Link href={`/watch/${animeId}/${prevEpisode.id}`}>
              <Button
                variant="outline"
                size="sm"
                className="gap-1 border-border/70"
                data-testid="button-prev-episode"
                onClick={() => { hasRedirected.current = false; }}
              >
                <ChevronLeft size={14} /> Ep {prevEpisode.episodeNumber}
              </Button>
            </Link>
          ) : <div />}

          {nextEpisode ? (
            <Link href={`/watch/${animeId}/${nextEpisode.id}`}>
              <Button
                size="sm"
                className="gap-1 bg-primary hover:bg-primary/90"
                data-testid="button-next-episode"
                onClick={() => { hasRedirected.current = false; }}
              >
                Ep {nextEpisode.episodeNumber} <ChevronRight size={14} />
              </Button>
            </Link>
          ) : <div />}
        </div>

        {/* All episodes */}
        {anime?.episodes && anime.episodes.length > 0 && (
          <div>
            <h2 className="text-sm font-bold text-muted-foreground mb-3 uppercase tracking-wide">All Episodes</h2>
            <div className="grid gap-1.5">
              {anime.episodes.map((ep) => (
                <Link key={ep.id} href={`/watch/${animeId}/${ep.id}`}>
                  <div
                    className={`flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-all ${
                      ep.id === episodeId
                        ? "bg-primary/20 border border-primary/40"
                        : "hover:bg-secondary/50 border border-transparent"
                    }`}
                    data-testid={`button-episode-${ep.id}`}
                    onClick={() => { hasRedirected.current = false; }}
                  >
                    <span className={`w-7 h-7 rounded flex items-center justify-center text-xs font-bold flex-shrink-0 ${ep.id === episodeId ? "bg-primary text-white" : "bg-secondary text-muted-foreground"}`}>
                      {ep.episodeNumber}
                    </span>
                    <span className={`text-sm truncate flex-1 ${ep.id === episodeId ? "text-primary font-semibold" : "text-foreground/80"}`}>
                      {ep.title}
                    </span>
                    {ep.id === episodeId
                      ? <Play size={12} className="text-primary flex-shrink-0 fill-primary" />
                      : <ExternalLink size={12} className="text-muted-foreground flex-shrink-0" />
                    }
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
