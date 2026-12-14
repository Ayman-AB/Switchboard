"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { toast } from "sonner";

import { apiFetch, form } from "@/lib/api";
import { toFlag, type Environment, type Flag, type FlagDTO, type FlagStatus } from "@/lib/flags";

const SELECTED_KEY = "switchboard.projectId";

export type ActionResult = { ok: boolean; status: number; message?: string };

type Maintenance = { message: string; returnAt?: string };

type DashboardContextValue = {
  env: Environment;
  setEnv: (env: Environment) => void;
  flags: Flag[];
  loading: boolean;
  hasProject: boolean;
  refresh: () => Promise<void>;
  addFlag: (name: string, key: string, description?: string) => Promise<ActionResult>;
  updateFlag: (key: string, name: string, description: string) => Promise<ActionResult>;
  setFlagStatus: (key: string, status: FlagStatus, maintenance?: Maintenance) => Promise<ActionResult>;
  deleteFlag: (key: string) => Promise<ActionResult>;
};

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [env, setEnv] = useState<Environment>("prod");
  const [flags, setFlags] = useState<Flag[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasProject, setHasProject] = useState(true);
  const pathname = usePathname();

  const load = useCallback(async () => {
    const projectId = localStorage.getItem(SELECTED_KEY);
    if (!projectId) {
      setHasProject(false);
      setFlags([]);
      setLoading(false);
      return;
    }
    setHasProject(true);
    try {
      const res = await apiFetch(`/flags?env=${env}&projectId=${projectId}`);
      if (res.ok) {
        const data: FlagDTO[] = await res.json();
        setFlags(data.map(toFlag));
      } else {
        if (res.status === 404) {
          // le projet choisi n'existe plus
          localStorage.removeItem(SELECTED_KEY);
          setHasProject(false);
        } else {
          toast.error((await res.text()) || "Could not load flags");
        }
        setFlags([]);
      }
    } catch {
      toast.error("Server unreachable");
    } finally {
      setLoading(false);
    }
  }, [env]);

  useEffect(() => {
    const handleProjectChange = () => {
      void load();
    };
    void load();
    window.addEventListener("switchboard:project", handleProjectChange);
    return () => window.removeEventListener("switchboard:project", handleProjectChange);
  }, [load, pathname]);

  /** Appel d'écriture : ajoute le projet actif, puis recharge la liste si tout va bien. */
  const call = useCallback(
    async (path: string, init: RequestInit): Promise<ActionResult> => {
      const projectId = localStorage.getItem(SELECTED_KEY);
      if (!projectId) {
        return { ok: false, status: 400, message: "No active project. Select a project first." };
      }
      const sep = path.includes("?") ? "&" : "?";
      try {
        const res = await apiFetch(`${path}${sep}projectId=${projectId}`, init);
        if (res.ok) {
          await load();
          return { ok: true, status: res.status };
        }
        return { ok: false, status: res.status, message: (await res.text()) || "Request failed" };
      } catch {
        return { ok: false, status: 0, message: "Server unreachable" };
      }
    },
    [load]
  );

  const addFlag = useCallback(
    (name: string, key: string, description = "") =>
      call("/flags", { method: "POST", body: form({ name, key, description }) }),
    [call]
  );

  const updateFlag = useCallback(
    (key: string, name: string, description: string) =>
      call(`/flags/${encodeURIComponent(key)}/update`, {
        method: "POST",
        body: form({ env, name, description }),
      }),
    [call, env]
  );

  const setFlagStatus = useCallback(
    (key: string, status: FlagStatus, maintenance?: Maintenance) =>
      call(`/flags/${encodeURIComponent(key)}/status`, {
        method: "POST",
        body: form({
          env,
          status,
          message: maintenance?.message ?? "",
          returnAt: maintenance?.returnAt ?? "",
        }),
      }),
    [call, env]
  );

  const deleteFlag = useCallback(
    (key: string) => call(`/flags/${encodeURIComponent(key)}`, { method: "DELETE" }),
    [call]
  );

  const value = useMemo(
    () => ({ env, setEnv, flags, loading, hasProject, refresh: load, addFlag, updateFlag, setFlagStatus, deleteFlag }),
    [env, flags, loading, hasProject, load, addFlag, updateFlag, setFlagStatus, deleteFlag]
  );
  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error("useDashboard must be used inside <DashboardProvider>");
  return ctx;
}