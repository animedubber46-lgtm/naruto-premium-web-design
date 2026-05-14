import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Play, Star } from "lucide-react";
import type { Anime } from "@workspace/api-client-react";

interface AnimeCardProps {
  anime: Anime;
  onFavorite?: (id: number) => void;
  isFavorited?: boolean;
}

export default function AnimeCard({ anime, onFavorite, isFavorited }: AnimeCardProps) {
  return (
    <Link href={`/anime/${anime.id}`} data-testid={`card-anime-${anime.id}`}>
      <div className="group relative rounded-xl overflow-hidden glass-panel border border-border hover-neon cursor-pointer transition-all duration-300 hover:scale-[1.03]">
        {/* Cover image */}
        <div className="relative aspect-[2/3] overflow-hidden bg-secondary">
          {anime.coverImage ? (
            <img
              src={anime.coverImage}
              alt={anime.title}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary/20 to-background flex items-center justify-center">
              <Play size={32} className="text-primary/50" />
            </div>
          )}

          {/* Overlay on hover */}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          {/* Status badge */}
          <div className="absolute top-2 left-2">
            <Badge
              className={`text-xs font-semibold ${
                anime.status === "ongoing"
                  ? "bg-green-500/20 text-green-400 border-green-500/30"
                  : "bg-blue-500/20 text-blue-400 border-blue-500/30"
              }`}
              variant="outline"
            >
              {anime.status === "ongoing" ? "Ongoing" : "Completed"}
            </Badge>
          </div>

          {/* Episode count */}
          <div className="absolute top-2 right-2">
            <Badge variant="outline" className="bg-black/50 text-xs border-white/20">
              {anime.episodeCount} eps
            </Badge>
          </div>

          {/* Favorite button */}
          {onFavorite && (
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onFavorite(anime.id);
              }}
              data-testid={`button-favorite-${anime.id}`}
              className="absolute bottom-2 right-2 p-1.5 rounded-full bg-black/50 backdrop-blur-sm border border-white/10 opacity-0 group-hover:opacity-100 transition-all hover:bg-primary/20 hover:border-primary/50"
            >
              <Star
                size={14}
                className={isFavorited ? "fill-yellow-400 text-yellow-400" : "text-white/70"}
              />
            </button>
          )}

          {/* Play button overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="p-3 rounded-full bg-primary/80 backdrop-blur-sm">
              <Play size={20} className="text-white fill-white" />
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="p-3">
          <h3 className="font-semibold text-sm line-clamp-1 text-foreground group-hover:text-primary transition-colors">
            {anime.title}
          </h3>
          <div className="flex flex-wrap gap-1 mt-1.5">
            {(anime.genres ?? []).slice(0, 2).map((g: string) => (
              <Badge key={g} variant="secondary" className="text-xs py-0 px-1.5 bg-primary/10 text-primary/80 border-primary/20">
                {g}
              </Badge>
            ))}
            {anime.releaseYear && (
              <span className="text-xs text-muted-foreground">{anime.releaseYear}</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
