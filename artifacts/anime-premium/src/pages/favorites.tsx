import { useListFavorites, useRemoveFavorite, getListFavoritesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AnimeCard from "@/components/AnimeCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Star } from "lucide-react";

export default function FavoritesPage() {
  const qc = useQueryClient();
  const { data: favorites = [], isLoading } = useListFavorites({
    query: { queryKey: getListFavoritesQueryKey() },
  });

  const removeFav = useRemoveFavorite({
    mutation: {
      onSuccess: () => qc.invalidateQueries({ queryKey: getListFavoritesQueryKey() }),
    },
  });

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-foreground mb-1 flex items-center gap-2">
            <Star size={22} className="text-yellow-400 fill-yellow-400" /> My Favorites
          </h1>
          <p className="text-muted-foreground text-sm">{favorites.length} saved titles</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] rounded-xl" />
            ))}
          </div>
        ) : favorites.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {favorites.map((anime) => (
              <AnimeCard
                key={anime.id}
                anime={anime}
                onFavorite={(id) => removeFav.mutate({ animeId: id })}
                isFavorited={true}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-muted-foreground">
            <Star size={48} className="mx-auto mb-4 opacity-30" />
            <p className="text-lg font-semibold">No favorites yet</p>
            <p className="text-sm mt-1">Browse anime and click the star to save them here</p>
          </div>
        )}
      </div>
    </div>
  );
}
