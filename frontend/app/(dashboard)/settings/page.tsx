"use client";

import { useEffect, useState } from "react";
import { Copy, Eye, EyeOff, MoreHorizontal, Plus } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { PageHead } from "@/components/dashboard/page-head";
import { useDashboard } from "@/components/dashboard/dashboard-provider";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useUser } from "@/components/user-provider";
import { DeleteProjectDialog } from "@/components/dashboard/delete-project-dialog";
import { cn } from "@/lib/utils";
import { slugify, type Environment } from "@/lib/flags";
import { API, apiFetch } from "@/lib/api";

type Env = {
  id: string;
  name: string;
  env: Environment;
  description: string;
  apiKey: string;
  keyPrefix: string;
  created: string;
  lastUsed: string;
  active: boolean;
  secretAvailable: boolean;
  persisted: boolean;
};

type ApiKeyRecord = {
  id: number;
  name: string;
  env?: Environment;
  environment?: Environment;
  keyPrefix: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
  key?: string;
};

type ProjectOption = {
  id: number;
  name: string;
};

const API_KEYS_URL = `${API}/keys`;
const SELECTED_PROJECT_KEY = "switchboard.projectId";
const PROJECT_NAME_KEY = "switchboard.projectName";
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
function randomKey(prefix: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return `sb_${prefix}_${Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("")}`;
}
const mask = (k: string) => `${k.match(/^(?:sb_[a-z0-9-]+_|sk_live_)/i)?.[0] ?? ""}••••••••••••••••`;
const prefixOf = (k: string) => k.split("_")[1];

const initialEnvs: Env[] = [];

const sections = ["General", "Environments", "Team access"] as const;

export default function SettingsPage() {
  const { env: activeEnvironment } = useDashboard();
  const { authenticatedFetch } = useUser();
  const [section, setSection] = useState<(typeof sections)[number]>("Environments");
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [selectingProject, setSelectingProject] = useState(false);
  const [envs, setEnvs] = useState(initialEnvs);
  const [keysLoading, setKeysLoading] = useState(false);
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [regen, setRegen] = useState<Env | null>(null);
  const [typed, setTyped] = useState("");
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);
  const [keyToDelete, setKeyToDelete] = useState<Env | null>(null);
  const [deletingKey, setDeletingKey] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTyped, setDeleteTyped] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProjects() {
      try {
        const response = await apiFetch("/projects");
        if (!response.ok) throw new Error((await response.text()) || "Could not load projects");
        const projectList = (await response.json()) as ProjectOption[];
        if (cancelled) return;

        setProjects(projectList);
        const storedId = localStorage.getItem(SELECTED_PROJECT_KEY);
        const selected = projectList.find((project) => String(project.id) === storedId);
        if (selected) {
          setSelectedProjectId(String(selected.id));
          localStorage.setItem(PROJECT_NAME_KEY, selected.name);
        } else {
          setSelectedProjectId("");
          if (storedId) {
            localStorage.removeItem(SELECTED_PROJECT_KEY);
            localStorage.removeItem(PROJECT_NAME_KEY);
          }
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Could not load projects");
        }
      } finally {
        if (!cancelled) setProjectsLoading(false);
      }
    }

    void loadProjects();
    return () => {
      cancelled = true;
    };
  }, []);

  async function changeProject(projectId: string) {
    const project = projects.find((item) => String(item.id) === projectId);
    if (!project || projectId === selectedProjectId || selectingProject) return;

    setSelectingProject(true);
    try {
      const response = await apiFetch(`/projects/${project.id}/select`, { method: "POST" });
      if (!response.ok) throw new Error((await response.text()) || "Could not select project");

      localStorage.setItem(SELECTED_PROJECT_KEY, String(project.id));
      localStorage.setItem(PROJECT_NAME_KEY, project.name);
      setSelectedProjectId(String(project.id));
      setEnvs([]);
      setVisible({});
      window.dispatchEvent(new Event("switchboard:project"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not select project");
    } finally {
      setSelectingProject(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    setEnvs([]);
    if (!selectedProjectId) {
      setKeysLoading(false);
      return () => {
        cancelled = true;
      };
    }
    setKeysLoading(true);

    authenticatedFetch(`${API_KEYS_URL}?environment=${activeEnvironment}&projectId=${encodeURIComponent(selectedProjectId)}`)
      .then(async (response) => {
        if (!response.ok) {
          const body = await response.json().catch(() => null) as { error?: string } | null;
          throw new Error(body?.error ?? "Could not load API keys");
        }
        return (await response.json()) as ApiKeyRecord[];
      })
      .then((keys) => {
        if (cancelled) return;
        setEnvs(keys.map((key) => {
          const keyEnv = key.env ?? key.environment ?? activeEnvironment;
          return {
            id: `api-${key.id}`,
            name: key.name,
            env: keyEnv,
            description: `${keyEnv.toUpperCase()} API key`,
            apiKey: key.key ?? key.keyPrefix,
            keyPrefix: key.keyPrefix,
            created: new Date(key.createdAt).toLocaleDateString(),
            lastUsed: "Never",
            active: key.status === "ACTIVE",
            secretAvailable: Boolean(key.key),
            persisted: true,
          };
        }));
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Couldn't load API keys");
        }
      })
      .finally(() => {
        if (!cancelled) setKeysLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeEnvironment, authenticatedFetch, selectedProjectId]);

  async function copyKey(env: Env) {
    try {
      await navigator.clipboard.writeText(env.apiKey);
      toast.success(`${env.name} API key copied`);
    } catch {
      toast.error("Couldn't copy the key");
    }
  }

  async function changeKeyStatus(env: Env) {
    const status = env.active ? "INACTIVE" : "ACTIVE";
    try {
      const response = await authenticatedFetch(`${API_KEYS_URL}/${env.id.slice(4)}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ status }),
      });
      if (!response.ok) throw new Error("Could not update API key");

      setEnvs((previous) => previous.map((key) => key.id === env.id ? { ...key, active: status === "ACTIVE" } : key));
      toast.success(`API key ${status === "ACTIVE" ? "enabled" : "disabled"}`);
    } catch {
      toast.error("Couldn't update API key");
    }
  }

  async function deleteApiKey() {
    if (!keyToDelete) return;
    setDeletingKey(true);
    try {
      const response = await authenticatedFetch(`${API_KEYS_URL}/${keyToDelete.id.slice(4)}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Could not delete API key");

      setEnvs((previous) => previous.filter((key) => key.id !== keyToDelete.id));
      setVisible((previous) => {
        const next = { ...previous };
        delete next[keyToDelete.id];
        return next;
      });
      setKeyToDelete(null);
      toast.success("API key deleted");
    } catch {
      toast.error("Couldn't delete API key");
    } finally {
      setDeletingKey(false);
    }
  }

  function closeRegen() {
    setRegen(null);
    setTyped("");
  }

  function confirmRegen() {
    if (!regen) return;
    setEnvs((prev) => prev.map((e) => (e.id === regen.id ? { ...e, apiKey: randomKey(prefixOf(e.apiKey)), created: "Just now", lastUsed: "Never" } : e)));
    setVisible((v) => ({ ...v, [regen.id]: false }));
    closeRegen();
    toast.success("New API key generated");
  }

  async function addEnv() {
    const slug = slugify(newName);
    if (!slug || !selectedProjectId) return;
    setCreating(true);
    try {
      const response = await authenticatedFetch(`${API_KEYS_URL}?projectId=${encodeURIComponent(selectedProjectId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ name: newName.trim(), environment: activeEnvironment }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error ?? "Could not create API key");
      }

      const key = (await response.json()) as ApiKeyRecord;
      const keyEnv = key.env ?? key.environment ?? activeEnvironment;
      const env: Env = {
        id: `api-${key.id}`,
        name: key.name,
        env: keyEnv,
        description: newDesc.trim() || "No description",
        apiKey: key.key ?? "",
        keyPrefix: key.keyPrefix,
        created: new Date(key.createdAt).toLocaleDateString(),
        lastUsed: "Never",
        active: key.status === "ACTIVE",
        secretAvailable: Boolean(key.key),
        persisted: true,
      };
      setEnvs((previous) => [...previous, env]);
      setVisible((previous) => ({ ...previous, [env.id]: true }));
      setAdding(false);
      setNewName("");
      setNewDesc("");
      toast.success("API key created");
    } catch {
      toast.error("Couldn't create API key");
    } finally {
      setCreating(false);
    }
  }

  const selectedEnvs = envs.filter((env) => env.env === activeEnvironment);

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 sm:px-8 sm:py-10">
      <PageHead title="Project settings" description="Manage environments, API keys, and project details." />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <Label htmlFor="settings-project">Project to manage</Label>
          <Select
            value={selectedProjectId}
            onValueChange={(projectId) => { void changeProject(projectId); }}
            disabled={projectsLoading || selectingProject || projects.length === 0}
          >
            <SelectTrigger id="settings-project" className="w-64 bg-background">
              <SelectValue placeholder={projectsLoading ? "Loading projects…" : "Select a project"} />
            </SelectTrigger>
            <SelectContent>
              {projects.map((project) => (
                <SelectItem key={project.id} value={String(project.id)}>{project.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {!projectsLoading && projects.length === 0 && (
          <Button asChild variant="outline"><Link href="/projects">Create a project</Link></Button>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto lg:flex-col">
          {sections.map((s) => (
            <button
              key={s}
              onClick={() => setSection(s)}
              aria-current={section === s ? "page" : undefined}
              className={cn("whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground", section === s && "bg-muted text-foreground")}
            >
              {s}
            </button>
          ))}
          <button onClick={() => setDeleting(true)} disabled={!selectedProjectId} className="whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50">
            Delete project
          </button>
        </nav>

        <div className="space-y-5">
          {section !== "Environments" ? (
            <div className="rounded-2xl border border-dashed bg-background p-12 text-center">
              <h2 className="text-lg font-semibold">{section}</h2>
              <p className="mt-1 text-sm text-muted-foreground">This section isn&apos;t part of the design yet.</p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">Environments</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Use separate API keys for development and live traffic.</p>
                </div>
                <Button variant="outline" onClick={() => setAdding(true)} disabled={!selectedProjectId || selectingProject}><Plus className="size-[18px]" strokeWidth={1.5} /> Add API key</Button>
              </div>

              {!selectedProjectId ? (
                <div className="rounded-2xl border border-dashed bg-background px-6 py-12 text-center text-sm text-muted-foreground">
                  Select a project above to view and manage its API keys.
                </div>
              ) : keysLoading ? (
                <div className="rounded-2xl border bg-background px-6 py-12 text-center text-sm text-muted-foreground">
                  Loading API keys…
                </div>
              ) : selectedEnvs.length === 0 ? (
                <div className="rounded-2xl border border-dashed bg-background px-6 py-12 text-center text-sm text-muted-foreground">
                  No API keys for this environment yet. Create one to get started.
                </div>
              ) : selectedEnvs.map((env) => (
                <section key={env.id} className="overflow-hidden rounded-2xl border bg-background">
                  <div className="flex items-center gap-4 p-5">
                    <span className={cn("flex size-10 items-center justify-center rounded-xl text-sm font-semibold", env.active ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground")}>
                      {env.name[0].toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="flex items-center gap-2 font-semibold">{env.name} <StatusBadge tone={env.env === "prod" ? "success" : "neutral"}>{env.env.toUpperCase()}</StatusBadge> {env.active && <StatusBadge tone="success">ACTIVE</StatusBadge>}</h3>
                      <p className="text-sm text-muted-foreground">{env.description}</p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label={`${env.name} options`}><MoreHorizontal className="size-5" strokeWidth={1.5} /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {env.persisted ? (
                          <>
                            {env.secretAvailable && <DropdownMenuItem onSelect={() => copyKey(env)}>Copy API key</DropdownMenuItem>}
                            <DropdownMenuItem onSelect={() => changeKeyStatus(env)}>{env.active ? "Disable API key" : "Enable API key"}</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setKeyToDelete(env)} className="text-destructive focus:text-destructive">Delete API key</DropdownMenuItem>
                          </>
                        ) : (
                          <>
                            <DropdownMenuItem onSelect={() => copyKey(env)}>Copy API key</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setRegen(env)} className="text-destructive focus:text-destructive">Regenerate key</DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <div className="border-t bg-muted/30 p-5">
                    <span className="text-xs font-medium text-muted-foreground">API key</span>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <code className="min-w-0 flex-1 truncate rounded-lg border bg-background px-3 py-2.5 font-mono text-sm">
                        {env.secretAvailable
                          ? visible[env.id] ? env.apiKey : mask(env.apiKey)
                          : `${env.keyPrefix}••••••••••••`}
                      </code>
                      {env.secretAvailable && (
                        <>
                          <Button variant="outline" onClick={() => setVisible((v) => ({ ...v, [env.id]: !v[env.id] }))}>
                            {visible[env.id] ? <EyeOff className="size-[18px]" strokeWidth={1.5} /> : <Eye className="size-[18px]" strokeWidth={1.5} />}
                            {visible[env.id] ? "Hide" : "Show"}
                          </Button>
                          <Button variant="outline" onClick={() => copyKey(env)}><Copy className="size-[18px]" strokeWidth={1.5} /> Copy</Button>
                        </>
                      )}
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">Created {env.created} · Last used {env.lastUsed}</p>
                  </div>
                  {env.active && !env.persisted && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t p-5">
                      <div className="text-sm"><b className="font-medium">Regenerate this key</b><p className="text-muted-foreground">Apps using the current key will stop working.</p></div>
                      <Button variant="destructive" onClick={() => setRegen(env)}>Regenerate</Button>
                    </div>
                  )}
                </section>
              ))}
            </>
          )}
        </div>
      </div>

      {/* Regenerate */}
      <Dialog open={!!regen} onOpenChange={(o) => !o && closeRegen()}>
        <DialogContent>
          <DialogHeader><DialogTitle>Regenerate {regen?.name} API key?</DialogTitle><DialogDescription className="sr-only">Confirm key regeneration.</DialogDescription></DialogHeader>
          <div className="flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">!</span>
            <p>The current key will stop working immediately. Update every app that uses it to avoid failed evaluations.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="regen-confirm">Type &quot;regenerate&quot; to continue</Label>
            <Input id="regen-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="regenerate" autoComplete="off" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeRegen}>Cancel</Button>
            <Button variant="destructive" disabled={typed.trim().toLowerCase() !== "regenerate"} onClick={confirmRegen}>Regenerate key</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete API key */}
      <Dialog open={!!keyToDelete} onOpenChange={(open) => { if (!open && !deletingKey) setKeyToDelete(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {keyToDelete?.name} API key?</DialogTitle>
            <DialogDescription>This permanently deletes the key. Apps using it will no longer be able to authenticate.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setKeyToDelete(null)} disabled={deletingKey}>Cancel</Button>
            <Button variant="destructive" onClick={deleteApiKey} disabled={deletingKey}>{deletingKey ? "Deleting…" : "Delete key"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add environment */}
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add an API key</DialogTitle><DialogDescription>Create a key for {projects.find((project) => String(project.id) === selectedProjectId)?.name ?? "the selected project"} in the currently selected environment.</DialogDescription></DialogHeader>
          <form id="add-env" onSubmit={(e) => { e.preventDefault(); addEnv(); }} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="env-name">Key name</Label><Input id="env-name" autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Web app" /></div>
            <div className="space-y-2"><Label htmlFor="env-desc">Description</Label><Input id="env-desc" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="What is it used for?" /><p className="text-xs text-muted-foreground">Environment: {activeEnvironment === "prod" ? "Production" : "Development"}</p></div>
          </form>
          <DialogFooter><Button variant="outline" onClick={() => setAdding(false)}>Cancel</Button><Button type="submit" form="add-env" disabled={!slugify(newName) || creating}>{creating ? "Creating…" : "Create API key"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete project */}
      <DeleteProjectDialog open={deleting} onOpenChange={setDeleting} />
    </div>
  );
}