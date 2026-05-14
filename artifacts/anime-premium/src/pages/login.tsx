import { useState } from "react";
import { useLocation } from "wouter";
import { useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { setToken } from "@/lib/customFetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import ParticleBackground from "@/components/ParticleBackground";
import { Crown, Eye, EyeOff, LogIn } from "lucide-react";
import { Link } from "wouter";

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { deviceId } = useAuth();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const loginMutation = useLogin({
    mutation: {
      onSuccess: (data) => {
        setToken(data.token);
        toast({ title: "Welcome back!", description: `Logged in as ${data.user.username}` });
        if (data.role === "owner") {
          setLocation("/admin");
        } else {
          setLocation("/browse");
        }
        // Reload to refresh auth context
        setTimeout(() => window.location.reload(), 100);
      },
      onError: (err: any) => {
        const msg = err?.data?.error || err?.message || "Login failed";
        toast({ title: "Login failed", description: msg, variant: "destructive" });
      },
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) return;
    loginMutation.mutate({ data: { username, password, deviceId } });
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-background">
      <ParticleBackground />

      {/* Background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/4 w-64 h-64 bg-accent/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-md px-4">
        {/* Buy Premium button */}
        <div className="text-center mb-6">
          <Link href="/premium">
            <Button
              variant="outline"
              className="border-primary/50 text-primary hover:bg-primary/10 neon-border font-semibold animate-pulse"
              data-testid="button-buy-premium-top"
            >
              <Crown size={16} className="mr-2" />
              Get Premium Access — Starting ₹10
            </Button>
          </Link>
        </div>

        {/* Card */}
        <div className="glass-panel rounded-2xl p-8 border border-primary/20 neon-border">
          {/* Logo & title */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary/20 border-2 border-primary/50 flex items-center justify-center">
              <span className="text-primary font-black text-2xl neon-text">AI</span>
            </div>
            <h1 className="text-xl font-black text-foreground leading-tight">
              AI WORLD WEB
            </h1>
            <p className="text-primary text-sm font-semibold neon-text mt-1">FOR PREMIUM USERS</p>
            <p className="text-muted-foreground text-xs mt-2">Sign in to access exclusive content</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="username" className="text-sm text-muted-foreground mb-1.5 block">
                Username
              </Label>
              <Input
                id="username"
                data-testid="input-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                className="bg-background/50 border-border/70 focus:border-primary/70 transition-colors"
                autoComplete="username"
              />
            </div>

            <div>
              <Label htmlFor="password" className="text-sm text-muted-foreground mb-1.5 block">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  data-testid="input-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="bg-background/50 border-border/70 focus:border-primary/70 transition-colors pr-10"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  data-testid="button-toggle-password"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary/90 font-semibold neon-border transition-all duration-300 hover:shadow-[0_0_20px_rgba(168,85,247,0.4)]"
              disabled={loginMutation.isPending || !username || !password}
              data-testid="button-submit-login"
            >
              {loginMutation.isPending ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <LogIn size={16} /> Sign In
                </span>
              )}
            </Button>
          </form>

          <div className="mt-6 text-center text-xs text-muted-foreground">
            Don't have access?{" "}
            <Link href="/premium" className="text-primary hover:underline font-semibold">
              Buy Premium
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
