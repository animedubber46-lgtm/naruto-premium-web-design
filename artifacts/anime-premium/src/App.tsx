import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { queryClient } from "@/lib/queryClient";
import { AuthProvider, useAuth } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import NotFound from "@/pages/not-found";

// Pages
import HomePage from "@/pages/home";
import LoginPage from "@/pages/login";
import BrowsePage from "@/pages/browse";
import AnimeDetailPage from "@/pages/anime-detail";
import WatchPage from "@/pages/watch";
import PremiumPage from "@/pages/premium";
import FavoritesPage from "@/pages/favorites";
import ContinueWatchingPage from "@/pages/continue-watching";
import SolveLinkPage from "@/pages/solve-link";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminUsersPage from "@/pages/admin/users";
import AdminAnimePage from "@/pages/admin/anime";
import AdminEpisodesPage from "@/pages/admin/episodes";
import AdminSolveLinksPage from "@/pages/admin/solve-links";

function ProtectedRoute({ children, requirePremium = false, requireOwner = false }: {
  children: React.ReactNode;
  requirePremium?: boolean;
  requireOwner?: boolean;
}) {
  const { user, role, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-10 h-10 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Redirect to="/login" />;
  if (requireOwner && role !== "owner") return <Redirect to="/" />;
  if (requirePremium && role !== "owner") {
    if (!user.premiumExpiresAt || new Date(user.premiumExpiresAt) < new Date()) {
      return <Redirect to="/premium" />;
    }
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { user } = useAuth();
  const [location] = useLocation();
  const isWatchPage = location.startsWith("/watch/");

  return (
    <>
      {!isWatchPage && <Navbar />}
      <Switch>
        <Route path="/" component={HomePage} />
        <Route path="/login" component={() => user ? <Redirect to="/" /> : <LoginPage />} />
        <Route path="/premium" component={PremiumPage} />
        <Route path="/solve-link" component={() => <ProtectedRoute><SolveLinkPage /></ProtectedRoute>} />
        <Route path="/browse" component={() => <ProtectedRoute requirePremium><BrowsePage /></ProtectedRoute>} />
        <Route path="/anime/:id" component={() => <ProtectedRoute requirePremium><AnimeDetailPage /></ProtectedRoute>} />
        <Route path="/watch/:animeId/:episodeId" component={() => <ProtectedRoute requirePremium><WatchPage /></ProtectedRoute>} />
        <Route path="/favorites" component={() => <ProtectedRoute requirePremium><FavoritesPage /></ProtectedRoute>} />
        <Route path="/continue-watching" component={() => <ProtectedRoute requirePremium><ContinueWatchingPage /></ProtectedRoute>} />
        <Route path="/admin" component={() => <ProtectedRoute requireOwner><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/users" component={() => <ProtectedRoute requireOwner><AdminUsersPage /></ProtectedRoute>} />
        <Route path="/admin/anime" component={() => <ProtectedRoute requireOwner><AdminAnimePage /></ProtectedRoute>} />
        <Route path="/admin/anime/:id/episodes" component={() => <ProtectedRoute requireOwner><AdminEpisodesPage /></ProtectedRoute>} />
        <Route path="/admin/solve-links" component={() => <ProtectedRoute requireOwner><AdminSolveLinksPage /></ProtectedRoute>} />
        <Route component={NotFound} />
      </Switch>
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
