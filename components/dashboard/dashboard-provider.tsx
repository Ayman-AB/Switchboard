"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { initialFlags, type Environment, type Flag, type FlagStatus } from "@/lib/flags";

type DashboardContextValue = {
  env: Environment;
  setEnv: (env: Environment) => void;
  flags: Flag[];
  setFlagStatus: (key: string, status: FlagStatus) => void;
  addFlag: (name: string, key: string) => void;
};

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [env, setEnv] = useState<Environment>("prod");
  const [flags, setFlags] = useState<Flag[]>(initialFlags);

  const setFlagStatus = useCallback((key: string, status: FlagStatus) => {
    setFlags((prev) => prev.map((f) => (f.key === key ? { ...f, status, changed: "Just now" } : f)));
  }, []);

  const addFlag = useCallback((name: string, key: string) => {
    setFlags((prev) => [{ name, key, status: "OFF", rollout: 0, changed: "Just now" }, ...prev]);
  }, []);

  const value = useMemo(
    () => ({ env, setEnv, flags, setFlagStatus, addFlag }),
    [env, flags, setFlagStatus, addFlag]
  );
  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard must be used inside <DashboardProvider>");
  return ctx;
}