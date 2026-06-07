import { useParams, useLocation, Link } from "wouter";
import {
  useGetStreamToken, useGetAnime, useSaveWatchProgress,
  getGetStreamTokenQueryKey, getGetAnimeQueryKey,
} from "@workspace/api-client-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Lock, Play, ChevronRight, ExternalLink } from "lucide-react";

// ── URL detection ─────────────────────────────────────────────────────────────

function isTelegramUrl(url: string) {
  return url.includes("t.me") || url.includes("telegram.me") || url.includes("telegram.org");
}

function isDriveUrl(url: string) {
  return url.includes("drive.google.com") || url.includes("docs.google.com");
}

function isObjectStoragePath(url: string) {
  return url.startsWith("/objects/");
}

function getYouTubeId(url: string) {
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1]! : null;
}

function getDriveEmbedUrl(url: string) {
  const m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([A-Za-z0-9_-]+)/);
  if (m) return `https://drive.google.com/file/d/${m[1]}/preview`;
  return url;
}

function isDirectVideo(url: string) {
  return /\.(mp4|webm|ogg|ogv|m3u8)(\?.*)?$/i.test(url);
}

// ── Video section ─────────────────────────────────────────────────────────────

function VideoSection({ url }: { url: string }) {
  // 1. Telegram → open-in-browser card
  if (isTelegramUrl(url)) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-blue-950/60 to-background gap-5 p-8">
        <div className="w-16 h-16 rounded-full bg-blue-500/20 border border-blue-500/30 flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="w-8 h-8 fill-blue-400">
            <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.562 8.248l-2.01 9.477c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.873.744z"/>
          </svg>
        </div>
        <div className="text-center">
          <p className="text-white font-semibold text-lg mb-1">Watch on Telegram</p>
          <p className="text-muted-foreground text-sm">This episode is hosted on Telegram</p>
        </div>
        <a href={url} target="_blank" rel="noopener noreferrer">
          <Button className="gap-2 bg-blue-600 hover:bg-blue-500 text-white px-8">
            <ExternalLink size={15} /> Open in Telegram
          </Button>
        </a>
      </div>
    );
  }

  // 2. Object storage upload → native video
  if (isObjectStoragePath(url)) {
    return (
      <video
        className="w-full h-full bg-black"
        controls
        autoPlay
        controlsList="nodownload"
        onContextMenu={(e) => e.preventDefault()}
        key={url}
      >
        <source src={`/api/storage${url}`} />
      </video>
    );
  }

  // 3. Direct video file → native video
  if (isDirectVideo(url)) {
    return (
      <video
        className="w-full h-full bg-black"
        controls
        autoPlay
        controlsList="nodownload"
        onContextMenu={(e) => e.preventDefault()}
        key={url}
      >
        <source src={url} />
      </video>
    );
  }

  // 4. YouTube
  const ytId = getYouTubeId(url);
  if (ytId) {
    return (
      <iframe
        key={ytId}
        src={`https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0`}
        className="w-full h-full border-0"
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
        allowFullScreen
      />
    );
  }

  // 5. Google Drive → iframe, block the "open externally" button with an overlay
  if (isDriveUrl(url)) {
    const embedUrl = getDriveEmbedUrl(url);
    return (
      <div className="relative w-full h-full">
        <iframe
          key={embedUrl}
          src={embedUrl}
          className="w-full h-full border-0"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
        />
        {/* Block the Drive "open in new tab" button (top-right corner) */}
        <div
          className="absolute top-0 right-0 w-16 h-14 z-10"
          style={{ pointerEvents: "all", background: "transparent" }}
          onContextMenu={(e) => e.preventDefault()}
        />
      </div>
    );
  }

  // 6. Generic iframe fallback
  return (
    <iframe
      key={url}
      src={url}
      className="w-full h-full border-0"
      allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
      allowFullScreen
      sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"
    />
  );
}

// ── Main Watch Page ───────────────────────────────────────────────────────────

export default function WatchPage() {
  const params = useParams<{ animeId: string; episodeId: string }>();
  const animeId = parseInt(params.animeId || "0");
  const episodeId = parseInt(params.episodeId || "0");
  const [, setLocation] = useLocation();

  const { data: anime } = useGetAnime(animeId, {
    query: { enabled: !!animeId, queryKey: getGetAnimeQueryKey(animeId) },
  });

  const { data: streamData, isLoading, error } = useGetStreamToken(animeId, episodeId, {
    query: { enabled: !!animeId && !!episodeId, queryKey: getGetStreamTokenQueryKey(animeId, episodeId) },
  });

  const saveProgress = useSaveWatchProgress();

  useEffect(() => {
    if (streamData?.videoUrl) {
      saveProgress.mutate({ data: { animeId, episodeId, progressSeconds: 0 } });
    }
  }, [episodeId]);

  // Link / devtools protection
  useEffect(() => {
    const prevent = (e: Event) => e.preventDefault();
    const preventKey = (e: KeyboardEvent) => {
      if (
        e.key === "F12" ||
        (e.ctrlKey && ["u", "U"].includes(e.key)) ||
        (e.ctrlKey && e.shiftKey && ["i", "I", "j", "J", "c", "C"].includes(e.key))
      ) e.preventDefault();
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
      style={{ userSelect: "none", WebkitUserSelect: "none" } as React.CSSProperties}
    >
      <div className="max-w-6xl mx-auto px-4">

        {/* Header */}
        <div className="flex items-center gap-3 mt-3 mb-3">
          <Button
            variant="ghost" size="sm"
            onClick={() => setLocation(`/anime/${animeId}`)}
            className="text-muted-foreground gap-1 flex-shrink-0"
            data-testid="button-back-to-anime"
          >
            <ChevronLeft size={15} /> {anime?.title ?? "Back"}
          </Button>
          {currentEpisode && (
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-muted-foreground text-sm flex-shrink-0">Ep {currentEpisode.episodeNumber} —</span>
              <span className="text-sm font-semibold text-foreground truncate">{currentEpisode.title}</span>
            </div>
          )}
        </div>

        {/* ── VIDEO PLAYER ── */}
        <div
          className="relative w-full rounded-xl overflow-hidden border border-primary/20 bg-black mb-4"
          style={{ aspectRatio: "16/9" }}
        >
          {isLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black z-10">
              <div className="w-12 h-12 border-2 border-primary/30 border-t-primary rounded-full animate-spin mb-4" />
              <p className="text-muted-foreground text-sm">Verifying access...</p>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black z-10 p-6">
              <Lock size={36} className="text-red-400 mb-4" />
              <p className="text-white font-semibold text-center mb-2">
                {errMsg?.includes("device")
                  ? "Account active on another device."
                  : errMsg?.includes("Premium")
                  ? "Premium subscription required to watch."
                  : errMsg || "Unable to load stream"}
              </p>
              {errMsg?.includes("Premium") && (
                <Link href="/premium">
                  <Button className="mt-3 bg-primary" data-testid="button-upgrade-premium">
                    Upgrade to Premium
                  </Button>
                </Link>
              )}
            </div>
          )}

          {streamData?.videoUrl && !error && (
            <VideoSection url={streamData.videoUrl} />
          )}
        </div>

        {/* ── EPISODE NAV ── */}
        <div className="flex items-center justify-between mb-5">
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

        {/* ── EPISODE LIST ── */}
        {anime?.episodes && anime.episodes.length > 0 && (
          <div>
            <h2 className="text-xs font-bold text-muted-foreground mb-3 uppercase tracking-widest">Episodes</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {anime.episodes.map((ep) => (
                <Link key={ep.id} href={`/watch/${animeId}/${ep.id}`}>
                  <div
                    className={`flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-all ${
                      ep.id === episodeId
                        ? "bg-primary/20 border border-primary/40"
                        : "hover:bg-secondary/50 border border-transparent"
                    }`}
                    data-testid={`button-episode-${ep.id}`}
                  >
                    <span className={`w-7 h-7 rounded flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                      ep.id === episodeId ? "bg-primary text-white" : "bg-secondary text-muted-foreground"
                    }`}>
                      {ep.episodeNumber}
                    </span>
                    <span className={`text-sm truncate flex-1 ${ep.id === episodeId ? "text-primary font-semibold" : "text-foreground/80"}`}>
                      {ep.title}
                    </span>
                    {ep.id === episodeId && <Play size={11} className="text-primary flex-shrink-0 fill-primary" />}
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
