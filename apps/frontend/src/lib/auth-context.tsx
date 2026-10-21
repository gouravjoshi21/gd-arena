import React, { createContext, useEffect, useState, useMemo, useCallback } from "react";
import { authApi } from "@/lib/api";

export interface User {
  id: number;
  email: string;
  name: string;
  role?: "ADMIN" | "USER" | null;
  avatarUrl?: string | null;
  googleId?: string | null;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, user?: User) => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = "accessToken";
const USER_KEY = "gd_arena_user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem(TOKEN_KEY);
  });

  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem(USER_KEY);
    if (!savedUser) return null;
    try {
      return JSON.parse(savedUser) as User;
    } catch {
      return null;
    }
  });

  const [isLoading] = useState<boolean>(false);

  // Sync token across browser tabs and handle silent refresh/logout events
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === TOKEN_KEY) {
        setToken(e.newValue);
        if (!e.newValue) {
          setUser(null);
          localStorage.removeItem(USER_KEY);
        }
      }
    };

    const handleTokenRefreshed = (e: Event) => {
      const customEvent = e as CustomEvent<{ token: string; user?: User }>;
      if (customEvent.detail?.token) {
        setToken(customEvent.detail.token);
      }
      if (customEvent.detail?.user) {
        setUser(customEvent.detail.user);
      }
    };

    const handleCustomLogout = () => {
      setToken(null);
      setUser(null);
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("gd_arena_token_refreshed", handleTokenRefreshed);
    window.addEventListener("gd_arena_logout", handleCustomLogout);

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("gd_arena_token_refreshed", handleTokenRefreshed);
      window.removeEventListener("gd_arena_logout", handleCustomLogout);
    };
  }, []);

  // Sync fresh user profile from backend to ensure accurate name & avatarUrl
  useEffect(() => {
    if (!token) return;
    let isCancelled = false;
    authApi
      .getMe(token)
      .then((res) => {
        if (!isCancelled && res.success && res.data?.user) {
          setUser(res.data.user);
          localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
        }
      })
      .catch((err) => {
        console.warn("User profile sync failed:", err);
      });
    return () => {
      isCancelled = true;
    };
  }, [token]);

  const login = useCallback((newToken: string, newUser?: User) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    if (newUser) {
      localStorage.setItem(USER_KEY, JSON.stringify(newUser));
      setUser(newUser);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch (err) {
      console.warn("Logout request failed:", err);
    } finally {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      setToken(null);
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token),
      isLoading,
      login,
      logout,
    }),
    [user, token, isLoading, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { useAuth } from "./use-auth";
