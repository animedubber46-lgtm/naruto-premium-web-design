import { useParams, useLocation } from "wouter";
import { useGetAnime, useAddFavorite, useRemoveFavorite, useListFavorites, getGetAnimeQueryKey, getListFavoritesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Play, Star, Calendar, Tv, ChevronLeft } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function AnimeDetailPage() {
  const params = useParams<{ id: string }>();
  const animeId = parseInt(params.id || "0");
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: anime, isLoading } = useGetAnime(animeId, {
    query: { enabled: !!animeId, queryKey: getGetAnimeQueryKey(animeId) },
  });

  const { data: favorites = [] } = useListFavorites({ query: { queryKey: getListFavoritesQueryKey() } });
  const isFav = favorites.some((f) => f.id === animeId);

  const addFav = useAddFavorite({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListFavoritesQueryKey() });
        toast({ title: "Added to favorites" });
      },
    },
  });
  const removeFav = useRemoveFavorite({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListFavoritesQueryKey() });
        toast({ title: "Removed from favorites" });
      },
    },
  });

  const handleFavorite = () => {
    if (isFav) {
      removeFav.mutate({ animeId });
    } else {
      addFav.mutate({ data: { animeId } });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background pt-16">
        <div className="max-w-5xl mx-auto px-4 py-8">
          <Skeleton className="h-8 w-40 mb-8" />
          <div className="flex gap-8">
            <Skeleton className="w-64 aspect-[2/3] rounded-xl flex-shrink-0" />
            <div className="flex-1 space-y-4">
              <Skeleton className="h-10 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!anime) {
    return (
      <div className="min-h-screen bg-background pt-16 flex items-center justify-center">
        <p className="text-muted-foreground">Anime not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-16 pb-12">
      {/* Hero backdrop */}
      {anime.coverImage && (
        <div
          className="absolute top-16 left-0 right-0 h-80 bg-cover bg-center opacity-20"
          style={{ backgroundImage: `url(${anime.coverImage})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background" />
        </div>
      )}

      <div className="relative max-w-5xl mx-auto px-4 py-8">
        {/* Back button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/browse")}
          className="mb-6 text-muted-foreground hover:text-foreground gap-1"
          data-testid="button-back-to-browse"
        >
          <ChevronLeft size={15} /> Back to Browse
        </Button>

        {/* Main info */}
        <div className="flex flex-col md:flex-row gap-8 mb-10">
          {/* Cover */}
          <div className="flex-shrink-0">
            <div className="w-48 md:w-64 aspect-[2/3] rounded-2xl overflow-hidden glass-panel border border-primary/20 neon-border">
              {anime.coverImage ? (
                <img src={anime.coverImage} alt={anime.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-primary/20 to-background flex items-center justify-center">
                  <Tv size={40} className="text-primary/50" />
                </div>
              )}
            </div>
          </div>

          {/* Details */}
          <div className="flex-1">
            <div className="flex flex-wrap gap-2 mb-3">
              <Badge
                variant="outline"
                className={anime.status === "ongoing"
                  ? "border-green-500/50 text-green-400 bg-green-500/10"
                  : "border-blue-500/50 text-blue-400 bg-blue-500/10"}
              >
                {anime.status === "ongoing" ? "Ongoing" : "Completed"}
              </Badge>
              {(anime.genres ?? []).map((g) => (
                <Badge key={g} variant="secondary" className="bg-primary/10 text-primary/80 border-primary/20 text-xs">
                  {g}
                </Badge>
              ))}
            </div>

            <h1 className="text-3xl md:text-4xl font-black text-foreground mb-3">{anime.title}</h1>

            <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
              {anime.releaseYear && (
                <span className="flex items-center gap-1">
                  <Calendar size={14} /> {anime.releaseYear}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Tv size={14} /> {anime.episodeCount} episodes
              </span>
            </div>

            {anime.description && (
              <p className="text-muted-foreground text-sm leading-relaxed mb-6">{anime.description}</p>
            )}

            <div className="flex gap-3 flex-wrap">
              {anime.episodes && anime.episodes.length > 0 && (
                <Link href={`/watch/${anime.id}/${anime.episodes[0].id}`}>
                  <Button
                    className="bg-primary hover:bg-primary/90 gap-2 neon-border"
                    data-testid="button-watch-first-episode"
                  >
                    <Play size={16} className="fill-white" /> Watch Episode 1
                  </Button>
                </Link>
              )}
              {user && (
                <Button
                  variant="outline"
                  onClick={handleFavorite}
                  className={`gap-2 ${isFav ? "border-yellow-400/50 text-yellow-400" : "border-border/70"}`}
                  data-testid="button-favorite-toggle"
                >
                  <Star size={15} className={isFav ? "fill-yellow-400" : ""} />
                  {isFav ? "Favorited" : "Add to Favorites"}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Episodes list */}
        <div>
          <h2 className="text-lg font-bold mb-4">Episodes</h2>
          {anime.episodes && anime.episodes.length > 0 ? (
            <div className="grid gap-2">
              {anime.episodes.map((ep) => (
                <Link key={ep.id} href={`/watch/${anime.id}/${ep.id}`}>
                  <div
                    className="glass-panel rounded-lg p-4 border border-border/50 hover-neon cursor-pointer flex items-center gap-4 group transition-all"
                    data-testid={`card-episode-${ep.id}`}
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                      <span className="text-primary font-bold text-sm">{ep.episodeNumber}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors truncate">
                        {ep.title}
                      </p>
                      <p className="text-xs text-muted-foreground">Episode {ep.episodeNumber}</p>
                    </div>
                    <Play
                      size={16}
                      className="text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0"
                    />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-muted-foreground">
              <Tv size={32} className="mx-auto mb-3 opacity-30" />
              <p>No episodes available yet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
