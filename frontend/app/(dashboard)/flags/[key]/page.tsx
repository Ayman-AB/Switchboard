"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Copy, ExternalLink, Wrench } from "lucide-react";
import { toast } from "sonner";

import { useDashboard } from "@/components/dashboard/dashboard-provider";
import { MaintenanceSchedulePanel } from "@/components/dashboard/maintenance-schedule-panel";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { type Flag, type FlagStatus } from "@/lib/flags";

const DEFAULT_MESSAGE = "We're making a few improvements. Please try again shortly.";
const tone = { ON: "success", MAINTENANCE: "warning", OFF: "neutral" } as const;
const card = "rounded-2xl border bg-background p-6";

const options: { id: FlagStatus; title: string; text: string }[] = [
  { id: "ON", title: "On", text: "Users get the new version" },
  { id: "OFF", title: "Off", text: "Users get the default experience" },
  { id: "MAINTENANCE", title: "Maintenance", text: "Show a maintenance page with your message" },
];

function toLocalDateTime(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function FlagDetailPage() {
  const { key } = useParams<{ key: string }>();
  const { flags, loading, env } = useDashboard();
  const flag = flags.find((f) => f.key === key);

  if (!flag) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-16 text-center sm:px-8">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading flag…</p>
        ) : (
          <>
            <h1 className="text-xl font-semibold">Flag not found</h1>
            <p className="mt-1 text-sm text-muted-foreground">It may have been deleted, or it belongs to another project.</p>
            <Button asChild className="mt-5">
              <Link href="/flags">Back to flags</Link>
            </Button>
          </>
        )}
      </div>
    );
  }

  // la clé force le formulaire à repartir des données du serveur après chaque rechargement
  const editorKey = [flag.key, env, flag.status, flag.updatedAt, flag.name, flag.maintenanceMessage, flag.maintenanceReturnAt].join("|");
  return <FlagEditor key={editorKey} flag={flag} />;
}

function FlagEditor({ flag }: { flag: Flag }) {
  const router = useRouter();
  const { env, setEnv, setFlagStatus, updateFlag, deleteFlag } = useDashboard();
  const envName = env === "prod" ? "Production" : "Development";

  const savedMessage = flag.maintenanceMessage ?? DEFAULT_MESSAGE;
  const [status, setStatus] = useState<FlagStatus>(flag.status);
  const [message, setMessage] = useState(savedMessage);
  const [savedBackAt, setSavedBackAt] = useState("");
  const [backAt, setBackAt] = useState("");
  const [name, setName] = useState(flag.name);
  const [description, setDescription] = useState(flag.description ?? "");
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const localDateTime = toLocalDateTime(flag.maintenanceReturnAt);
    setBackAt(localDateTime);
    setSavedBackAt(localDateTime);
  }, [flag.maintenanceReturnAt]);

  const statusDirty =
    status !== flag.status ||
    (status === "MAINTENANCE" && (message !== savedMessage || backAt !== savedBackAt));
  const detailsDirty = name !== flag.name || description !== (flag.description ?? "");

  const previewLink = `/maintenance?message=${encodeURIComponent(message)}&back=${encodeURIComponent(
    backAt ? new Date(backAt).toISOString() : ""
  )}`;
  const backText = backAt ? new Date(backAt).toLocaleString() : null;

  async function saveStatus() {
    if (status === "MAINTENANCE" && !message.trim()) {
      toast.error("Write a maintenance message first");
      setConfirm(false);
      return;
    }
    setBusy(true);
    const r = await setFlagStatus(
      flag.key,
      status,
      status === "MAINTENANCE"
        ? { message: message.trim(), returnAt: backAt ? new Date(backAt).toISOString() : "" }
        : undefined
    );
    setBusy(false);
    setConfirm(false);
    if (r.ok) toast.success(`Status saved to ${envName}`);
    else toast.error(r.message ?? "Could not save the status");
  }

  function requestSaveStatus() {
    if (flag.status === "ON" && status !== "ON") setConfirm(true);
    else saveStatus();
  }

  async function saveDetails() {
    if (!name.trim()) {
      toast.error("The flag name is required");
      return;
    }
    setBusy(true);
    const r = await updateFlag(flag.key, name.trim(), description.trim());
    setBusy(false);
    if (r.ok) toast.success("Flag updated");
    else toast.error(r.message ?? "Could not update the flag");
  }

  async function confirmDelete() {
    setBusy(true);
    const r = await deleteFlag(flag.key);
    setBusy(false);
    if (r.ok) {
      toast.success("Flag deleted");
      router.push("/flags");
    } else {
      setDeleting(false);
      toast.error(r.message ?? "Could not delete the flag");
    }
  }

  return (
    <div className="pb-16">
      {/* Header */}
      <div className="border-b bg-background px-4 pt-8 sm:px-8">
        <div className="mx-auto max-w-[1200px]">
          <nav className="text-sm text-muted-foreground">
            <Link href="/flags" className="hover:text-foreground">Flags</Link> <span>/</span> <span>{flag.name}</span>
          </nav>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-[28px] font-semibold tracking-tight">{flag.name}</h1>
                <StatusBadge tone={tone[flag.status]}>{flag.status}</StatusBadge>
              </div>
              <p className="mt-1 flex items-center gap-1.5 font-mono text-sm text-muted-foreground">
                {flag.key}
                <button
                  aria-label="Copy flag key"
                  className="rounded p-1 hover:bg-muted hover:text-foreground"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(flag.key);
                      toast.success("Flag key copied");
                    } catch {
                      toast.error("Couldn't copy the key");
                    }
                  }}
                >
                  <Copy className="size-[15px]" strokeWidth={1.5} />
                </button>
              </p>
            </div>
          </div>
          <div className="mt-6 flex gap-6" role="tablist" aria-label="Environment">
            {(["dev", "prod"] as const).map((e) => (
              <button
                key={e}
                role="tab"
                aria-selected={env === e}
                onClick={() => setEnv(e)}
                className={cn(
                  "-mb-px flex items-center gap-2 border-b-2 border-transparent pb-3 text-sm font-medium text-muted-foreground hover:text-foreground",
                  env === e && "border-primary text-foreground"
                )}
              >
                {e === "dev" ? "Development" : "Production"}
                {e === "prod" && <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-400">Live</span>}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1200px] gap-6 px-4 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.85fr)]">
        <div className="space-y-6">
          {/* Status */}
          <section className={card}>
            <h2 className="text-lg font-semibold">Status in {envName}</h2>
            <p className="mt-1 text-sm text-muted-foreground">Each environment has its own status.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Flag status">
              {options.map((o) => (
                <button
                  key={o.id}
                  role="radio"
                  aria-checked={status === o.id}
                  onClick={() => setStatus(o.id)}
                  className={cn(
                    "rounded-xl border p-4 text-left transition-colors hover:bg-muted/50",
                    status === o.id && "border-primary bg-primary/5 ring-1 ring-primary"
                  )}
                >
                  <span className={cn("mb-3 flex size-4 items-center justify-center rounded-full border", status === o.id && "border-primary")}>
                    {status === o.id && <span className="size-2 rounded-full bg-primary" />}
                  </span>
                  <b className="block text-sm font-medium">{o.title}</b>
                  <small className="text-xs text-muted-foreground">{o.text}</small>
                </button>
              ))}
            </div>

            {status === "MAINTENANCE" && (
              <div className="mt-5 space-y-4 border-t pt-5">
                <div className="space-y-2">
                  <Label htmlFor="msg">Maintenance message</Label>
                  <Textarea id="msg" value={message} maxLength={1000} onChange={(e) => setMessage(e.target.value)} />
                </div>
                <div className="space-y-2 sm:max-w-xs">
                  <Label htmlFor="back">Back at (optional)</Label>
                  <Input id="back" type="datetime-local" value={backAt} onChange={(e) => setBackAt(e.target.value)} />
                </div>
              </div>
            )}

            <div className="mt-6 flex justify-end">
              <Button disabled={!statusDirty || busy} onClick={requestSaveStatus}>Save status</Button>
            </div>
          </section>

          {/* Details */}
          <section className={card}>
            <h2 className="text-lg font-semibold">Details</h2>
            <div className="mt-5 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="d-name">Flag name</Label>
                <Input id="d-name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Flag key</Label>
                <Input value={flag.key} disabled />
                <p className="text-xs text-muted-foreground">The key cannot be changed, your app uses it.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="d-desc">Description</Label>
                <Textarea id="d-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <Button disabled={!detailsDirty || busy} onClick={saveDetails}>Save details</Button>
            </div>
          </section>

          {/* Danger zone */}
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-destructive/30 p-6">
            <div>
              <h2 className="text-lg font-semibold text-destructive">Danger zone</h2>
              <p className="mt-1 text-sm text-muted-foreground">Permanently delete this flag from every environment.</p>
            </div>
            <Button variant="destructive" onClick={() => setDeleting(true)}>Delete flag</Button>
          </section>
        </div>

        {/* Aside */}
        <aside className="space-y-4">
          <div className={card}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">What users see</span>
              <StatusBadge tone={tone[status]}>{status}</StatusBadge>
            </div>
            {status === "MAINTENANCE" ? (
              <div className="mt-4 rounded-xl border bg-muted/40 p-4 text-center">
                <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                  <Wrench className="size-5" strokeWidth={1.5} />
                </div>
                <b className="mt-3 block">We&apos;ll be right back</b>
                <p className="mt-1 text-sm text-muted-foreground">{message || DEFAULT_MESSAGE}</p>
                {backText && <p className="mt-2 text-xs" suppressHydrationWarning>Expected back: {backText}</p>}
                <Button asChild variant="outline" size="sm" className="mt-4">
                  <a href={previewLink} target="_blank" rel="noreferrer">
                    <ExternalLink className="size-4" /> Open maintenance page
                  </a>
                </Button>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                {status === "ON" ? "Users receive the new version." : "Users receive the default experience."}
              </p>
            )}
          </div>
          <MaintenanceSchedulePanel flagKey={flag.key} />
        </aside>
      </div>

      {/* Confirmation avant de couper un flag actif */}
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Turn off {flag.name}?</DialogTitle>
            <DialogDescription>
              {envName} users will immediately stop receiving the new version. You can turn it back on at any time.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button variant="destructive" disabled={busy} onClick={saveStatus}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suppression */}
      <Dialog open={deleting} onOpenChange={setDeleting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {flag.name}?</DialogTitle>
            <DialogDescription>This permanently removes the flag from every environment. This can&apos;t be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(false)}>Cancel</Button>
            <Button variant="destructive" disabled={busy} onClick={confirmDelete}>Delete flag</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}