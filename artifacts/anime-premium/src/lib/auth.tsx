import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useGetMe, useLogout } from "@workspace/api-client-react";
import type { CurrentUser } from "@workspace/api-client-react";
import { useLocation } from "wouter";

interface AuthContextType {
  user: CurrentUser | null;
  role: "owner" | "user" | null;
  isLoading: boolean;
  logout: () => void;
  deviceId: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function generateDeviceId(): string {
  const cached = localStorage.getItem("deviceId");
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  let fingerprint = "fallback-device-id-" + Math.random().toString(36).substring(2);

  if (ctx) {
    ctx.textBaseline = "top";
    ctx.font = "14px 'Arial'";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#f60";
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = "#069";
    ctx.fillText("AnimePremiumFingerprint", 2, 15);
    ctx.fillStyle = "rgba(102, 204, 0, 0.7)";
    ctx.fillText("AnimePremiumFingerprint", 4, 17);

    const b64 = canvas.toDataURL();
    let hash = 0;
    for (let i = 0; i < b64.length; i++) {
      hash = ((hash << 5) - hash) + b64.charCodeAt(i);
      hash = hash & hash;
    }
    fingerprint = `device-${Math.abs(hash)}`;
  }

  localStorage.setItem("deviceId", fingerprint);
  return fingerprint;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data: user, isLoading: isUserLoading, refetch } = useGetMe({
    query: { retry: false, queryKey: ["getMe"] }
  });

  const logoutMutation = useLogout();
  const [, setLocation] = useLocation();
  const [deviceId] = useState(() => generateDeviceId());

  // If the token is present but /me fails with 401, clear the token
  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (!token && !isUserLoading && !user) return;
  }, [user, isUserLoading]);

  const logout = () => {
    // Clear token immediately for responsiveness
    localStorage.removeItem("authToken");
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        refetch();
        setLocation("/login");
        setTimeout(() => window.location.reload(), 50);
      }
    });
  };

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        role: user?.role || null,
        isLoading: isUserLoading,
        logout,
        deviceId
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
