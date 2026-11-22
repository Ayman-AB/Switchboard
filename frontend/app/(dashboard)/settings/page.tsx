"use client";

import { useEffect, useState } from "react";
import { Copy, Eye, EyeOff, MoreHorizontal, Plus } from "lucide-react";
import { toast } from "sonner";

import { PageHead } from "@/components/dashboard/page-head";
import { useDashboard } from "@/components/dashboard/dashboard-provider";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { slugify, type Environment } from "@/lib/flags";

type Env = {
  id: string;
  name: string;
  environment: Environment;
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
  environment: Environment;
  keyPrefix: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
  key?: string;
};

const API_KEYS_URL = "http://localhost:8080/switchboard/api/keys";
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
function randomKey(prefix: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return `sb_${prefix}_${Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("")}`;
}
const mask = (k: string) => `${k.match(/^(?:sb_[a-z0-9-]+_|sk_live_)/i)?.[0] ?? ""}••••••••••••••••`;
const prefixOf = (k: string) => k.split("_")[1];

const initialEnvs: Env[] = [
  { id: "prod", name: "Production", environment: "prod", description: "Used by your live application", apiKey: "sb_prod_C8jf39Fh2kLm7pQ4", keyPrefix: "sb_prod_", created: "Nov 2, 2025", lastUsed: "3 minutes ago", active: true, secretAvailable: true, persisted: false },
  { id: "dev", name: "Development", environment: "dev", description: "Used for local and test environments", apiKey: "sb_dev_Qm4tX92LpR7vNa3K", keyPrefix: "sb_dev_", created: "Nov 2, 2025", lastUsed: "2 hours ago", active: false, secretAvailable: true, persisted: false },
];

const sections = ["General", "Environments", "Team access"] as const;

export default function SettingsPage() {
  const { env: activeEnvironment } = useDashboard();
  const [section, setSection] = useState<(typeof sections)[number]>("Environments");
  const [envs, setEnvs] = useState(initialEnvs);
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

    fetch(`${API_KEYS_URL}?environment=${activeEnvironment}`, { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load API keys");
        return (await response.json()) as ApiKeyRecord[];
      })
      .then((keys) => {
        if (cancelled) return;
        setEnvs((previous) => {
          const existingIds = new Set(previous.map((env) => env.id));
          return [
            ...previous,
            ...keys
              .filter((key) => !existingIds.has(`api-${key.id}`))
              .map((key) => ({
                id: `api-${key.id}`,
                name: key.name,
                environment: key.environment ?? "dev",
                description: `${key.environment.toUpperCase()} API key`,
                apiKey: key.key ?? key.keyPrefix,
                keyPrefix: key.keyPrefix,
                created: new Date(key.createdAt).toLocaleDateString(),
                lastUsed: "Never",
                active: key.status === "ACTIVE",
                secretAvailable: false,
                persisted: true,
              })),
          ];
        });
      })
      .catch(() => {
        if (!cancelled) toast.error("Couldn't load API keys");
      });

    return () => {
      cancelled = true;
    };
  }, [activeEnvironment]);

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
      const response = await fetch(`${API_KEYS_URL}/${env.id.slice(4)}/status`, {
        method: "PUT",
        credentials: "include",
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
      const response = await fetch(`${API_KEYS_URL}/${keyToDelete.id.slice(4)}`, {
        method: "DELETE",
        credentials: "include",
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
    if (!slug) return;
    setCreating(true);
    try {
      const response = await fetch(API_KEYS_URL, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ name: newName.trim(), environment: activeEnvironment }),
      });
      if (!response.ok) throw new Error("Could not create API key");

      const key = (await response.json()) as ApiKeyRecord;
      const env: Env = {
        id: `api-${key.id}`,
        name: key.name,
        environment: key.environment,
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

  const selectedEnvs = envs.filter((env) => env.environment === activeEnvironment);

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 sm:px-8 sm:py-10">
      <PageHead title="Project settings" description="Manage environments, API keys, and project details." />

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
          <button onClick={() => setDeleting(true)} className="whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10">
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
                <Button variant="outline" onClick={() => setAdding(true)}><Plus className="size-[18px]" strokeWidth={1.5} /> Add API key</Button>
              </div>

              {selectedEnvs.map((env) => (
                <section key={env.id} className="overflow-hidden rounded-2xl border bg-background">
                  <div className="flex items-center gap-4 p-5">
                    <span className={cn("flex size-10 items-center justify-center rounded-xl text-sm font-semibold", env.active ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" : "bg-muted text-muted-foreground")}>
                      {env.name[0].toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="flex items-center gap-2 font-semibold">{env.name} <StatusBadge tone={env.environment === "prod" ? "success" : "neutral"}>{env.environment.toUpperCase()}</StatusBadge> {env.active && <StatusBadge tone="success">ACTIVE</StatusBadge>}</h3>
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
          <DialogHeader><DialogTitle>Add an API key</DialogTitle><DialogDescription>Create a key for the currently selected environment.</DialogDescription></DialogHeader>
          <form id="add-env" onSubmit={(e) => { e.preventDefault(); addEnv(); }} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="env-name">Key name</Label><Input id="env-name" autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Web app" /></div>
            <div className="space-y-2"><Label htmlFor="env-desc">Description</Label><Input id="env-desc" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="What is it used for?" /><p className="text-xs text-muted-foreground">Environment: {activeEnvironment === "prod" ? "Production" : "Development"}</p></div>
          </form>
          <DialogFooter><Button variant="outline" onClick={() => setAdding(false)}>Cancel</Button><Button type="submit" form="add-env" disabled={!slugify(newName) || creating}>{creating ? "Creating…" : "Create API key"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete project */}
      <Dialog open={deleting} onOpenChange={(o) => { setDeleting(o); if (!o) setDeleteTyped(""); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete Northstar?</DialogTitle><DialogDescription>This permanently deletes the project, its flags, environments and API keys. This can&apos;t be undone.</DialogDescription></DialogHeader>
          <div className="space-y-2"><Label htmlFor="del-confirm">Type &quot;Northstar&quot; to continue</Label><Input id="del-confirm" value={deleteTyped} onChange={(e) => setDeleteTyped(e.target.value)} autoComplete="off" /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(false)}>Cancel</Button>
            <Button variant="destructive" disabled={deleteTyped !== "Northstar"} onClick={() => { setDeleting(false); setDeleteTyped(""); toast.success("Project deleted (demo only)"); }}>Delete project</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}