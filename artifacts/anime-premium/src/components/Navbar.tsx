import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { Menu, X, Crown, LogOut, Search, Star, Play, LayoutDashboard } from "lucide-react";

export default function Navbar() {
  const { user, role, logout } = useAuth();
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const premiumExpiry = user?.premiumExpiresAt ? new Date(user.premiumExpiresAt) : null;
  const daysLeft = premiumExpiry
    ? Math.max(0, Math.ceil((premiumExpiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  const navLinks = role === "owner"
    ? [
        { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
        { href: "/admin/users", label: "Users", icon: Crown },
        { href: "/admin/anime", label: "Anime", icon: Play },
      ]
    : user
    ? [
        { href: "/browse", label: "Browse", icon: Search },
        { href: "/favorites", label: "Favorites", icon: Star },
        { href: "/continue-watching", label: "Continue", icon: Play },
      ]
    : [];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-panel border-b border-primary/20">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/50 flex items-center justify-center group-hover:bg-primary/30 transition-all">
            <span className="text-primary font-black text-sm">AI</span>
          </div>
          <span className="hidden sm:block font-bold text-sm text-foreground/90 leading-tight max-w-[160px]">
            AI WORLD WEB<br />
            <span className="text-primary text-xs font-semibold neon-text">FOR PREMIUM USERS</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-1">
          {navLinks.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href}>
              <Button
                variant={location === href ? "default" : "ghost"}
                size="sm"
                className={location === href ? "neon-border" : "text-muted-foreground hover:text-foreground"}
                data-testid={`nav-link-${label.toLowerCase()}`}
              >
                <Icon size={14} className="mr-1.5" />
                {label}
              </Button>
            </Link>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {user ? (
            <>
              {role === "user" && daysLeft <= 5 && daysLeft > 0 && (
                <Badge variant="outline" className="hidden sm:flex text-yellow-400 border-yellow-400/50 text-xs">
                  {daysLeft}d left
                </Badge>
              )}
              {role === "owner" && (
                <Badge className="hidden sm:flex bg-primary/20 text-primary border-primary/50 text-xs">
                  <Crown size={10} className="mr-1" /> Owner
                </Badge>
              )}
              <span className="hidden sm:block text-sm text-muted-foreground font-medium">
                {user.username}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={logout}
                data-testid="button-logout"
                className="text-muted-foreground hover:text-destructive"
              >
                <LogOut size={15} />
              </Button>
            </>
          ) : (
            <>
              <Link href="/premium">
                <Button size="sm" variant="outline" className="hidden sm:flex border-primary/50 text-primary hover:bg-primary/10 neon-border text-xs">
                  <Crown size={12} className="mr-1" /> Get Premium
                </Button>
              </Link>
              <Link href="/login">
                <Button size="sm" className="bg-primary hover:bg-primary/90 text-xs" data-testid="button-login-nav">
                  Login
                </Button>
              </Link>
            </>
          )}

          {/* Mobile menu toggle */}
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            data-testid="button-menu-toggle"
          >
            {menuOpen ? <X size={16} /> : <Menu size={16} />}
          </Button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden glass-panel border-t border-primary/10 px-4 py-3 flex flex-col gap-2">
          {navLinks.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setMenuOpen(false)}>
              <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground">
                <Icon size={14} className="mr-2" />
                {label}
              </Button>
            </Link>
          ))}
          {!user && (
            <>
              <Link href="/premium" onClick={() => setMenuOpen(false)}>
                <Button variant="outline" size="sm" className="w-full border-primary/50 text-primary">
                  <Crown size={12} className="mr-1" /> Get Premium
                </Button>
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
