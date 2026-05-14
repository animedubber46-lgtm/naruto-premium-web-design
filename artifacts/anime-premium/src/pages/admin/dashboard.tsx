import { useGetAdminStats, getGetAdminStatsQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Crown, Users, Tv, Activity, ChevronRight, TrendingUp } from "lucide-react";
import AnimeCard from "@/components/AnimeCard";

export default function AdminDashboard() {
  const { data: stats, isLoading } = useGetAdminStats({
    query: { queryKey: getGetAdminStatsQueryKey() },
  });

  const statCards = stats
    ? [
        { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-blue-400", bg: "bg-blue-400/10 border-blue-400/20" },
        { label: "Premium Users", value: stats.premiumUsers, icon: Crown, color: "text-primary", bg: "bg-primary/10 border-primary/20" },
        { label: "Total Anime", value: stats.totalAnime, icon: Tv, color: "text-green-400", bg: "bg-green-400/10 border-green-400/20" },
        { label: "Active Sessions", value: stats.activeSessions, icon: Activity, color: "text-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/20" },
      ]
    : [];

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-1">
            <Crown size={20} className="text-primary" />
            <span className="text-primary text-sm font-semibold">Owner Panel</span>
          </div>
          <h1 className="text-2xl font-black text-foreground">Dashboard</h1>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
            : statCards.map(({ label, value, icon: Icon, color, bg }) => (
                <div key={label} className={`glass-panel rounded-xl p-5 border ${bg}`} data-testid={`card-stat-${label.toLowerCase().replace(/ /g, "-")}`}>
                  <div className="flex items-start justify-between mb-3">
                    <Icon size={18} className={color} />
                    <TrendingUp size={13} className="text-muted-foreground" />
                  </div>
                  <p className={`text-3xl font-black ${color}`}>{value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{label}</p>
                </div>
              ))}
        </div>

        {/* Quick actions */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          {[
            { href: "/admin/users", label: "Manage Users", desc: "Add, edit, disable premium users", icon: Users },
            { href: "/admin/anime", label: "Manage Anime", desc: "Add anime and episodes", icon: Tv },
            { href: "/admin/solve-links", label: "Solve Links", desc: "Manage geo-gated posts", icon: Activity },
          ].map(({ href, label, desc, icon: Icon }) => (
            <Link key={href} href={href}>
              <div className="glass-panel rounded-xl p-5 border border-border/50 hover-neon cursor-pointer group flex items-center justify-between" data-testid={`card-quick-${label.toLowerCase().replace(/ /g, "-")}`}>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10 border border-primary/20 group-hover:bg-primary/20 transition-colors">
                    <Icon size={16} className="text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">{label}</p>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </div>
                </div>
                <ChevronRight size={14} className="text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
            </Link>
          ))}
        </div>

        {/* Recently added */}
        {stats && stats.recentlyAdded.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-foreground">Recently Added</h2>
              <Link href="/admin/anime">
                <span className="text-primary text-xs hover:underline cursor-pointer">View all →</span>
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {stats.recentlyAdded.map((anime) => (
                <AnimeCard key={anime.id} anime={anime} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
