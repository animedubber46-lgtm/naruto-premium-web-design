import { useParams, useLocation, Link } from "wouter";
import {
  useGetStreamToken, useGetAnime, useSaveWatchProgress,
  getGetStreamTokenQueryKey, getGetAnimeQueryKey,
} from "@workspace/api-client-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Lock, Play, ChevronRight, AlertCircle } from "lucide-react";

// ── URL detection helpers ─────────────────────────────────────────────────────

function getYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/,
    /youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1]!;
  }
  return null;
}

function getDriveFileId(url: string): string | null {
  const m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([A-Za-z0-9_-]+)/);
  return m ? m[1]! : null;
}

function isDirectVideo(url: string): boolean {
  return /\.(mp4|webm|ogg|ogv|mkv|m3u8)(\?.*)?$/i.test(url);
}

type EmbedType =
  | { kind: "youtube"; embedUrl: string }
  | { kind: "drive"; embedUrl: string }
  | { kind: "direct"; src: string }
  | { kind: "iframe"; src: string }
  | { kind: "none" };

function resolveEmbed(url: string | null | undefined): EmbedType {
  if (!url) return { kind: "none" };
  const ytId = getYouTubeId(url);
  if (ytId) return { kind: "youtube", embedUrl: `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0` };
  const driveId = getDriveFileId(url);
  if (driveId) return { kind: "drive", embedUrl: `https://drive.google.com/file/d/${driveId}/preview` };
  if (isDirectVideo(url)) return { kind: "direct", src: url };
  return { kind: "iframe", src: url };
}

// ── Video Player ──────────────────────────────────────────────────────────────

function VideoPlayer({ url }: { url: string }) {
  const embed = resolveEmbed(url);
  const [err, setErr] = useState(false);

  if (embed.kind === "none") return null;

  if (embed.kind === "direct") {
    return (
      <video
        className="w-full h-full bg-black"
        controls
        autoPlay
        controlsList="nodownload"
        onContextMenu={(e) => e.preventDefault()}
      >
        <source src={embed.src} />
        Your browser does not support the video tag.
      </video>
    );
  }

  const iframeSrc = embed.kind === "youtube" ? embed.embedUrl
    : embed.kind === "drive" ? embed.embedUrl
    : embed.src;

  return (
    <>
      {err ? (
        <div className="w-full h-full flex flex-col items-center justify-center bg-black text-white gap-3 p-6">
          <AlertCircle size={36} className="text-red-400" />
          <p className="text-sm text-center text-gray-300">
            This video couldn't be embedded. The source may require direct access.
          </p>
        </div>
      ) : (
        <iframe
          src={iframeSrc}
          className="w-full h-full border-0"
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          allowFullScreen
          onError={() => setErr(true)}
          sandbox={embed.kind === "iframe" ? "allow-scripts allow-same-origin allow-forms allow-presentation" : undefined}
        />
      )}
    </>
  );
}

// ── Main Watch Page ───────────────────────────────────────────────────────────

export default function WatchPage() {
  const params = useParams<{ animeId: string; episodeId: string }>();
  const animeId = parseInt(params.animeId || "0");
  const episodeId = parseInt(params.episodeId || "0");
  const [, setLocation] = useLocation();
  const progressSaved = useRef(false);

  const { data: anime } = useGetAnime(animeId, {
    query: { enabled: !!animeId, queryKey: getGetAnimeQueryKey(animeId) },
  });

  const { data: streamData, isLoading, error } = useGetStreamToken(animeId, episodeId, {
    query: { enabled: !!animeId && !!episodeId, queryKey: getGetStreamTokenQueryKey(animeId, episodeId) },
  });

  const saveProgress = useSaveWatchProgress();

  // Save initial progress once per episode
  useEffect(() => {
    if (streamData?.videoUrl && !progressSaved.current) {
      progressSaved.current = true;
      saveProgress.mutate({ data: { animeId, episodeId, progressSeconds: 0 } });
    }
  }, [streamData]);

  // Reset progress flag when episode changes
  useEffect(() => {
    progressSaved.current = false;
  }, [episodeId]);

  // Link protection — disable right-click & devtools shortcuts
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
      {/* Wide layout for player */}
      <div className="max-w-6xl mx-auto px-4">

        {/* Back + episode title */}
        <div className="flex items-center gap-3 mt-3 mb-3">
          <Button
            variant="ghost"
            size="sm"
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

        {/* ── VIDEO PLAYER AREA ── */}
        <div className="relative w-full rounded-xl overflow-hidden border border-primary/20 bg-black mb-4"
          style={{ aspectRatio: "16/9" }}>

          {/* Loading state */}
          {isLoading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-10">
              <div className="w-12 h-12 border-2 border-primary/30 border-t-primary rounded-full animate-spin mb-4" />
              <p className="text-muted-foreground text-sm">Verifying access...</p>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 z-10 p-6">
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

          {/* Actual player */}
          {streamData?.videoUrl && !error && (
            <VideoPlayer url={streamData.videoUrl} />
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
                    {ep.id === episodeId && (
                      <Play size={11} className="text-primary flex-shrink-0 fill-primary" />
                    )}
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
