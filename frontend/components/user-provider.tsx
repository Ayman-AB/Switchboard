"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { API } from "@/lib/api";

export type User = {
  id: number;
  fullname: string;
  fullName?: string;
  email: string;
  role: string;
};

type UserContextValue = {
  user: User | null;
  isVerifying: boolean;
  verify: () => Promise<boolean>;
  authenticatedFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  logout: () => Promise<void>;
};

const UserContext = createContext<UserContextValue | null>(null);
const AUTH_URL = `${API}/auth`;

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const verify = useCallback(async () => {
    setIsVerifying(true);
    try {
      const response = await fetch(`${AUTH_URL}/me`, {
        credentials: "include",
        cache: "no-store",
      });

      if (response.status === 401) {
        setUser(null);
        return false;
      }
      if (!response.ok) {
        throw new Error("Could not verify the login session");
      }

      setUser((await response.json()) as User);
      return true;
    } finally {
      setIsVerifying(false);
    }
  }, []);

  const authenticatedFetch = useCallback(async (input: RequestInfo | URL, init?: RequestInit) => {
    const response = await fetch(input, {
      ...init,
      credentials: "include",
    });
    if (response.status === 401) {
      setUser(null);
    }
    return response;
  }, []);

  const logout = useCallback(async () => {
    const response = await fetch(`${AUTH_URL}/logout`, {
      method: "POST",
      credentials: "include",
    });
    if (!response.ok) {
      throw new Error("Could not log out");
    }

    setUser(null);
  }, []);

  return (
    <UserContext.Provider value={{ user, isVerifying, verify, authenticatedFetch, logout }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used inside <UserProvider>");
  }
  return context;
}
