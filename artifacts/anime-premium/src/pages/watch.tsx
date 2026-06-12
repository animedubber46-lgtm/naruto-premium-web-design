import { useParams, useLocation, Link } from "wouter";
import {
  useGetStreamToken, useGetAnime, useSaveWatchProgress,
  getGetStreamTokenQueryKey, getGetAnimeQueryKey,
} from "@workspace/api-client-react";
import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Lock, Play, ChevronRight, ExternalLink, Maximize, Minimize, RotateCcw, Settings, X } from "lucide-react";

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

// ── Video content (inside the 16/9 box) ───────────────────────────────────────

function VideoSection({ url }: { url: string }) {
  // 1. Telegram → open-in-browser card
  if (isTelegramUrl(url)) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-blue-950/60 to-black gap-5 p-8">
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

  // 5. Google Drive → iframe shifted up so Drive's toolbar (Pop-out button) is clipped out of view
  if (isDriveUrl(url)) {
    const embedUrl = getDriveEmbedUrl(url);
    // Shift the iframe UP by 48px and make it taller by 48px so the top Drive toolbar
    // (which holds the "Pop-out" arrow) is hidden above the overflow:hidden boundary.
    return (
      <div className="relative w-full h-full bg-black overflow-hidden">
        <iframe
          key={embedUrl}
          src={embedUrl}
          className="absolute border-0"
          style={{ top: -80, left: 0, width: "100%", height: "calc(100% + 80px)" }}
          allow="autoplay; picture-in-picture"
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

// ── Floating Watermark ────────────────────────────────────────────────────────

function FloatingWatermarks({ label }: { label: string }) {
  const [pos, setPos] = useState({ x: 30, y: 40 });

  useEffect(() => {
    const move = () => setPos({
      x: 5 + Math.random() * 70,
      y: 5 + Math.random() * 75,
    });
    move();
    const id = setInterval(move, 6000);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className="absolute pointer-events-none select-none transition-all duration-[2000ms] ease-in-out"
      style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
    >
      <span
        className="font-bold text-sm text-white whitespace-nowrap tracking-widest uppercase"
        style={{ textShadow: "0 0 12px rgba(0,0,0,1), 0 0 4px rgba(0,0,0,1)" }}
      >
        {label}
      </span>
    </div>
  );
}

// ── Main Watch Page ───────────────────────────────────────────────────────────

export default function WatchPage() {
  const params = useParams<{ animeId: string; episodeId: string }>();
  const animeId = parseInt(params.animeId || "0");
  const episodeId = parseInt(params.episodeId || "0");
  const [, setLocation] = useLocation();
  const playerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [rotateAngle, setRotateAngle] = useState(0);
  const [showSettings, setShowSettings] = useState(false);

  const { user } = useAuth();
  const watermarkLabel = "AI WORLD ANIME DUBBER";
  const [screenBlocked, setScreenBlocked] = useState(false);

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

  // Screen recording deterrent — blackout on tab hide; blur only outside fullscreen
  useEffect(() => {
    let restoreTimer: ReturnType<typeof setTimeout>;

    const block = () => {
      clearTimeout(restoreTimer);
      setScreenBlocked(true);
    };
    const unblock = () => {
      clearTimeout(restoreTimer);
      restoreTimer = setTimeout(() => setScreenBlocked(false), 1200);
    };

    // visibilitychange fires in both windowed and fullscreen — tab hide always blackouts
    const onVisibility = () => {
      if (document.visibilityState === "hidden") block(); else unblock();
    };

    // blur/focus only in windowed mode — in fullscreen, blur fires on every iframe focus
    // change and causes unwanted blinking
    const onBlur = () => {
      if (!document.fullscreenElement) block();
    };
    const onFocus = () => {
      if (!document.fullscreenElement) unblock();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);

    return () => {
      clearTimeout(restoreTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  // Track fullscreen state
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // ── Link / devtools / screenshot key protection ──
  useEffect(() => {
    const prevent = (e: Event) => e.preventDefault();

    const preventKey = (e: KeyboardEvent) => {
      const k = e.key;
      const ctrl = e.ctrlKey, shift = e.shiftKey, meta = e.metaKey, alt = e.altKey;

      // DevTools
      if (k === "F12") { e.preventDefault(); return; }
      if (ctrl && ["u", "U"].includes(k)) { e.preventDefault(); return; }
      if (ctrl && shift && ["i", "I", "j", "J", "c", "C"].includes(k)) { e.preventDefault(); return; }

      // Screenshot shortcuts → block + show blackout
      const isScreenshot =
        k === "PrintScreen" ||
        k === "Print" ||
        (meta && shift && ["3", "4", "5", "s", "S"].includes(k)) ||  // macOS
        (ctrl && shift && ["s", "S"].includes(k)) ||                  // some tools
        (meta && ctrl && shift && ["3", "4"].includes(k)) ||          // macOS partial
        (alt && k === "PrintScreen") ||                                // Alt+PrtSc
        (ctrl && k === "PrintScreen") ||                              // Ctrl+PrtSc
        (ctrl && alt && ["a", "A"].includes(k)) ||                    // QQ/WeChat
        (meta && shift && k === "4") ||                               // macOS area
        k === "Snapshot";

      if (isScreenshot) {
        e.preventDefault();
        setScreenBlocked(true);
        setTimeout(() => setScreenBlocked(false), 2000);
      }
    };

    document.addEventListener("contextmenu", prevent);
    document.addEventListener("keydown", preventKey);
    return () => {
      document.removeEventListener("contextmenu", prevent);
      document.removeEventListener("keydown", preventKey);
    };
  }, []);

  // ── Clipboard image monitoring (catches tools that bypass key events) ──
  useEffect(() => {
    const checkClipboard = async () => {
      try {
        if (navigator.clipboard?.read) {
          const items = await navigator.clipboard.read();
          for (const item of items) {
            if (item.types.some((t) => t.startsWith("image/"))) {
              setScreenBlocked(true);
              setTimeout(() => setScreenBlocked(false), 2500);
              break;
            }
          }
        }
      } catch {
        // Clipboard permission denied — normal, ignore
      }
    };
    const id = setInterval(checkClipboard, 2000);
    return () => clearInterval(id);
  }, []);

  // ── Fullscreen ──
  const handleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) {
      await playerRef.current?.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  }, []);

  // ── Rotate ──
  const handleRotate = useCallback(async () => {
    // Try native Screen Orientation API first (mobile)
    try {
      const orientation = screen.orientation as any;
      if (orientation?.lock) {
        const current = screen.orientation.type;
        if (current.includes("portrait")) {
          await orientation.lock("landscape");
        } else {
          await orientation.lock("portrait");
        }
        return;
      }
    } catch {
      // Not supported or requires fullscreen — fall through to CSS rotation
    }

    // CSS rotation fallback (desktop)
    const next = (rotateAngle + 90) % 360;
    setRotateAngle(next);
    if (playerRef.current) {
      if (next === 90 || next === 270) {
        playerRef.current.style.transform = `rotate(${next}deg)`;
        playerRef.current.style.width = "56.25vw";
        playerRef.current.style.height = "100vw";
        playerRef.current.style.margin = "auto";
      } else {
        playerRef.current.style.transform = "";
        playerRef.current.style.width = "";
        playerRef.current.style.height = "";
        playerRef.current.style.margin = "";
      }
    }
  }, [rotateAngle]);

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
          ref={playerRef}
          className="group relative w-full rounded-xl overflow-hidden border border-primary/20 bg-black mb-0"
          style={{ aspectRatio: "16/9" }}
          onClick={() => { if (showSettings) setShowSettings(false); }}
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

          {/* Screen recording blackout — covers entire player when tab is hidden */}
          {screenBlocked && (
            <div className="absolute inset-0 z-50 bg-black flex flex-col items-center justify-center gap-3 pointer-events-none select-none">
              <div className="text-white/60 text-sm font-semibold tracking-widest uppercase">AI WORLD ANIME DUBBER</div>
              <div className="text-white/30 text-xs">Protected Content</div>
            </div>
          )}

          {/* ── Floating overlay controls (settings + fullscreen buttons) ── */}
          {streamData?.videoUrl && !error && (
            <div className="absolute inset-0 z-30 pointer-events-none">

              {/* Permanent top-right blocker — covers Drive Pop-out button in ALL modes including fullscreen */}
              <div
                className="absolute top-0 right-0 pointer-events-auto"
                style={{ width: 130, height: 90, background: "transparent", cursor: "default" }}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onContextMenu={(e) => e.preventDefault()}
              />

              {/* Dynamic floating watermark */}
              <FloatingWatermarks label={watermarkLabel} />

              {/* Settings gear — top-right, appears on hover */}
              <div className="absolute top-3 right-3 pointer-events-auto flex flex-col items-end gap-2">
                <button
                  onClick={(e) => { e.stopPropagation(); setShowSettings((s) => !s); }}
                  title="Video settings"
                  className={`flex items-center justify-center w-9 h-9 rounded-full bg-black/70 border border-white/10 text-white/80 hover:text-white hover:bg-black/90 hover:border-primary/50 transition-all shadow-lg opacity-0 group-hover:opacity-100 focus:opacity-100 ${showSettings ? "opacity-100 border-primary/60 bg-black/90" : ""}`}
                  data-testid="button-video-settings"
                >
                  <Settings size={16} />
                </button>

                {/* Settings dropdown panel */}
                {showSettings && (
                  <div
                    className="bg-black/90 border border-white/10 rounded-xl shadow-2xl p-3 w-52 text-sm pointer-events-auto"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
                      <span className="font-semibold text-white text-xs uppercase tracking-widest">Settings</span>
                      <button onClick={() => setShowSettings(false)} className="text-white/40 hover:text-white transition-colors">
                        <X size={14} />
                      </button>
                    </div>

                    <button
                      onClick={() => { handleRotate(); setShowSettings(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-all text-left"
                    >
                      <RotateCcw size={14} className="flex-shrink-0" />
                      <span>Rotate Screen</span>
                    </button>

                    <button
                      onClick={() => { handleFullscreen(); setShowSettings(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/10 text-white/80 hover:text-white transition-all text-left"
                    >
                      {isFullscreen ? <Minimize size={14} className="flex-shrink-0" /> : <Maximize size={14} className="flex-shrink-0" />}
                      <span>{isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Fullscreen floating controls — bottom bar, only in fullscreen */}
              {isFullscreen && (
                <div className="absolute bottom-0 left-0 right-0 pointer-events-auto flex items-center justify-end gap-2 px-4 py-3 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={handleRotate}
                    title="Rotate screen"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/60 border border-white/10 text-xs font-medium text-white/80 hover:text-white hover:bg-white/20 transition-all"
                    data-testid="button-rotate-fullscreen"
                  >
                    <RotateCcw size={14} />
                    <span>Rotate</span>
                  </button>
                  <button
                    onClick={handleFullscreen}
                    title="Exit fullscreen"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/80 border border-primary/40 text-xs font-medium text-white hover:bg-primary transition-all"
                    data-testid="button-exit-fullscreen"
                  >
                    <Minimize size={14} />
                    <span>Exit</span>
                  </button>
                </div>
              )}

            </div>
          )}
        </div>

        {/* ── PLAYER CONTROLS BAR ── */}
        {streamData?.videoUrl && !error && (
          <div className="flex items-center justify-end gap-2 px-1 py-1.5 mb-3 bg-black/60 rounded-b-xl border-x border-b border-primary/20">
            {/* Rotate */}
            <button
              onClick={handleRotate}
              title="Rotate screen"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-white/10 transition-all"
              data-testid="button-rotate"
            >
              <RotateCcw size={14} />
              <span className="hidden sm:inline">Rotate</span>
            </button>

            {/* Fullscreen */}
            <button
              onClick={handleFullscreen}
              title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-primary hover:text-white hover:bg-primary/40 transition-all border border-primary/30"
              data-testid="button-fullscreen"
            >
              {isFullscreen ? <Minimize size={14} /> : <Maximize size={14} />}
              <span className="hidden sm:inline">{isFullscreen ? "Exit" : "Fullscreen"}</span>
            </button>
          </div>
        )}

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
