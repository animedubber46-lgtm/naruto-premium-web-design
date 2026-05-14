import { useGetFeaturedAnime, useGetRecentAnime } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import AnimeCard from "@/components/AnimeCard";
import ParticleBackground from "@/components/ParticleBackground";
import { Crown, Play, ChevronRight, Zap } from "lucide-react";
import { useState, useEffect } from "react";
import type { Anime } from "@workspace/api-client-react";

export default function HomePage() {
  const { user, role } = useAuth();
  const { data: featured = [], isLoading: featuredLoading } = useGetFeaturedAnime({
    query: { queryKey: ["getGetFeaturedAnime"] },
  });
  const { data: recent = [], isLoading: recentLoading } = useGetRecentAnime({
    query: { queryKey: ["getGetRecentAnime"] },
  });
  const [heroIndex, setHeroIndex] = useState(0);

  // Auto-rotate hero
  useEffect(() => {
    if (featured.length <= 1) return;
    const timer = setInterval(() => {
      setHeroIndex((i) => (i + 1) % featured.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [featured.length]);

  const heroAnime: Anime | undefined = featured[heroIndex];

  return (
    <div className="min-h-screen bg-background">
      <ParticleBackground />

      {/* Hero Section */}
      <div className="relative pt-16 min-h-[80vh] flex flex-col">
        {/* Background image */}
        {heroAnime?.coverImage && (
          <div
            className="absolute inset-0 bg-cover bg-center transition-all duration-1000"
            style={{ backgroundImage: `url(${heroAnime.coverImage})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
          </div>
        )}
        {!heroAnime?.coverImage && (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-background" />
        )}

        <div className="relative z-10 flex-1 flex items-center max-w-7xl mx-auto w-full px-6 py-20">
          <div className="max-w-xl">
            {featuredLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-12 w-96" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : heroAnime ? (
              <>
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-3 py-1 text-xs font-bold bg-primary/20 text-primary border border-primary/40 rounded-full neon-text">
                    FEATURED
                  </span>
                  {heroAnime.status === "ongoing" && (
                    <span className="flex items-center gap-1 px-2 py-1 text-xs text-green-400 border border-green-400/30 rounded-full bg-green-400/10">
                      <Zap size={10} /> Ongoing
                    </span>
                  )}
                </div>
                <h1 className="text-4xl md:text-5xl font-black text-foreground leading-tight mb-4">
                  {heroAnime.title}
                </h1>
                <p className="text-muted-foreground text-sm leading-relaxed mb-6 line-clamp-3">
                  {heroAnime.description}
                </p>
                <div className="flex gap-3">
                  {user ? (
                    <Link href={`/anime/${heroAnime.id}`}>
                      <Button className="bg-primary hover:bg-primary/90 gap-2 font-semibold neon-border" data-testid="button-hero-watch">
                        <Play size={16} className="fill-white" /> Watch Now
                      </Button>
                    </Link>
                  ) : (
                    <Link href="/premium">
                      <Button className="bg-primary hover:bg-primary/90 gap-2 font-semibold neon-border" data-testid="button-hero-premium">
                        <Crown size={16} /> Get Premium
                      </Button>
                    </Link>
                  )}
                  <Link href="/browse">
                    <Button variant="outline" className="gap-2 border-border/70" data-testid="button-hero-browse">
                      Browse All
                    </Button>
                  </Link>
                </div>
              </>
            ) : (
              <div>
                <h1 className="text-4xl md:text-5xl font-black mb-4">
                  <span className="neon-text text-primary">AI WORLD WEB</span>
                  <br />
                  <span className="text-foreground">FOR PREMIUM USERS</span>
                </h1>
                <p className="text-muted-foreground mb-6">Your exclusive anime streaming portal. Premium access required.</p>
                <div className="flex gap-3">
                  <Link href="/premium">
                    <Button className="bg-primary gap-2 neon-border" data-testid="button-get-premium">
                      <Crown size={16} /> Get Premium
                    </Button>
                  </Link>
                  <Link href="/login">
                    <Button variant="outline" data-testid="button-login-hero">Login</Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Hero dots */}
        {featured.length > 1 && (
          <div className="relative z-10 flex justify-center gap-2 pb-8">
            {featured.map((_, i) => (
              <button
                key={i}
                onClick={() => setHeroIndex(i)}
                className={`w-2 h-2 rounded-full transition-all ${i === heroIndex ? "bg-primary w-6" : "bg-muted"}`}
                data-testid={`button-hero-dot-${i}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Non-premium CTA */}
      {!user && (
        <div className="relative z-10 max-w-7xl mx-auto px-6 pb-12">
          <div className="glass-panel rounded-2xl p-8 border border-primary/20 text-center neon-border">
            <Crown size={40} className="mx-auto text-primary mb-4" />
            <h2 className="text-2xl font-black mb-2 neon-text text-primary">Unlock Premium Access</h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Access hundreds of anime episodes, watch in HD, and enjoy an ad-free experience from just ₹10.
            </p>
            <div className="flex gap-3 justify-center">
              <Link href="/premium">
                <Button className="bg-primary hover:bg-primary/90 neon-border gap-2" data-testid="button-cta-premium">
                  <Crown size={16} /> View Plans
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" data-testid="button-cta-login">Already have account?</Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Recently Added */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 pb-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-foreground">Recently Added</h2>
          <Link href="/browse">
            <Button variant="ghost" size="sm" className="text-primary gap-1" data-testid="button-view-all">
              View All <ChevronRight size={14} />
            </Button>
          </Link>
        </div>

        {recentLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[2/3] rounded-xl" />
            ))}
          </div>
        ) : recent.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {recent.map((anime) => (
              <AnimeCard key={anime.id} anime={anime} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <Play size={40} className="mx-auto mb-3 opacity-30" />
            <p>No anime added yet. Check back soon!</p>
          </div>
        )}
      </div>
    </div>
  );
}
