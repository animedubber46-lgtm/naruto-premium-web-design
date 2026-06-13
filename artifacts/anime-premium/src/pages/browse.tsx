import { useState } from "react";
import { useListAnime, useListFavorites, useAddFavorite, useRemoveFavorite, getListFavoritesQueryKey, getListAnimeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import AnimeCard from "@/components/AnimeCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";

const GENRES = ["Action", "Adventure", "Comedy", "Drama", "Fantasy", "Horror", "Mystery", "Romance", "Sci-Fi", "Slice of Life", "Sports", "Supernatural", "Thriller"];

export default function BrowsePage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedGenre, setSelectedGenre] = useState("");
  const [status, setStatus] = useState("");
  const qc = useQueryClient();

  const { data, isLoading } = useListAnime(
    { page, limit: 20, search: debouncedSearch || undefined, genre: selectedGenre || undefined, status: status || undefined },
    { query: { queryKey: getListAnimeQueryKey({ page, limit: 20, search: debouncedSearch, genre: selectedGenre, status }) } }
  );

  const { data: favorites = [] } = useListFavorites({ query: { queryKey: getListFavoritesQueryKey() } });
  const favIds = new Set(favorites.map((f) => f.id));

  const addFav = useAddFavorite({
    mutation: {
      onSuccess: () => qc.invalidateQueries({ queryKey: getListFavoritesQueryKey() }),
    },
  });
  const removeFav = useRemoveFavorite({
    mutation: {
      onSuccess: () => qc.invalidateQueries({ queryKey: getListFavoritesQueryKey() }),
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedSearch(search);
    setPage(1);
  };

  const handleFavorite = (animeId: string) => {
    if (favIds.has(animeId)) {
      removeFav.mutate({ animeId });
    } else {
      addFav.mutate({ data: { animeId } });
    }
  };

  const totalPages = data ? Math.ceil(data.total / 20) : 1;
  const anime = data?.anime ?? [];

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-foreground mb-1">Browse Anime</h1>
          <p className="text-muted-foreground text-sm">Explore our full collection</p>
        </div>

        {/* Search & Filters */}
        <div className="glass-panel rounded-xl p-4 border border-border/50 mb-6 space-y-3">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                data-testid="input-search-anime"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search anime titles..."
                className="pl-9 bg-background/50 border-border/70 focus:border-primary/70"
              />
            </div>
            <Button type="submit" size="sm" className="bg-primary hover:bg-primary/90" data-testid="button-search-submit">
              Search
            </Button>
          </form>

          {/* Genre filters */}
          <div className="flex flex-wrap gap-1.5">
            <Badge
              variant={selectedGenre === "" ? "default" : "outline"}
              className="cursor-pointer"
              onClick={() => { setSelectedGenre(""); setPage(1); }}
              data-testid="badge-genre-all"
            >
              All
            </Badge>
            {GENRES.map((g) => (
              <Badge
                key={g}
                variant={selectedGenre === g ? "default" : "outline"}
                className={`cursor-pointer transition-colors ${selectedGenre === g ? "bg-primary text-white" : "hover:border-primary/50 hover:text-primary"}`}
                onClick={() => { setSelectedGenre(g === selectedGenre ? "" : g); setPage(1); }}
                data-testid={`badge-genre-${g.toLowerCase()}`}
              >
                {g}
              </Badge>
            ))}
          </div>

          {/* Status filter */}
          <div className="flex gap-2">
            {["", "ongoing", "completed"].map((s) => (
              <Button
                key={s || "all"}
                size="sm"
                variant={status === s ? "default" : "outline"}
                onClick={() => { setStatus(s); setPage(1); }}
                className={`text-xs ${status === s ? "bg-primary" : ""}`}
                data-testid={`button-status-${s || "all"}`}
              >
                {s === "" ? "All Status" : s.charAt(0).toUpperCase() + s.slice(1)}
              </Button>
            ))}
          </div>
        </div>

        {/* Anime Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {Array.from({ length: 20 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] rounded-xl" />
            ))}
          </div>
        ) : anime.length > 0 ? (
          <>
            <div className="text-sm text-muted-foreground mb-4">
              {data?.total} results
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {anime.map((a) => (
                <AnimeCard
                  key={a.id}
                  anime={a}
                  onFavorite={handleFavorite}
                  isFavorited={favIds.has(a.id)}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 mt-8">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page <= 1}
                  data-testid="button-page-prev"
                >
                  <ChevronLeft size={14} />
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page >= totalPages}
                  data-testid="button-page-next"
                >
                  <ChevronRight size={14} />
                </Button>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-20 text-muted-foreground">
            <Search size={48} className="mx-auto mb-4 opacity-30" />
            <p className="text-lg font-semibold">No anime found</p>
            <p className="text-sm mt-1">Try different search terms or filters</p>
          </div>
        )}
      </div>
    </div>
  );
}
