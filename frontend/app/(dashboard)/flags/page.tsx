"use client";

import { useState } from "react";
import Link from "next/link";
import { MoreHorizontal, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { PageHead } from "@/components/dashboard/page-head";
import { useDashboard } from "@/components/dashboard/dashboard-provider";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { parseServerDate, slugify, type Flag } from "@/lib/flags";

const tone = { ON: "success", MAINTENANCE: "warning", OFF: "neutral" } as const;

export default function FlagsPage() {
  const { env, flags, loading, hasProject, setFlagStatus, addFlag, updateFlag, deleteFlag } = useDashboard();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busy, setBusy] = useState(false);

  // désactivation
  const [turnOff, setTurnOff] = useState<Flag | null>(null);
  const [understood, setUnderstood] = useState(false);

  // création
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [keyEdited, setKeyEdited] = useState(false);
  const [description, setDescription] = useState("");

  // modification
  const [editing, setEditing] = useState<Flag | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  // suppression
  const [toDelete, setToDelete] = useState<Flag | null>(null);

  const filtered = flags.filter(
    (f) =>
      `${f.name} ${f.key}`.toLowerCase().includes(query.toLowerCase()) &&
      (statusFilter === "all" || f.status === statusFilter)
  );

  const envName = env === "prod" ? "Production" : "Development";

  async function turnOn(flag: Flag) {
    const r = await setFlagStatus(flag.key, "ON");
    if (r.ok) toast.success("Flag turned on");
    else toast.error(r.message ?? "Could not change the status");
  }

  function closeTurnOff() {
    setTurnOff(null);
    setUnderstood(false);
  }

  async function confirmTurnOff() {
    if (!turnOff || busy) return;
    setBusy(true);
    const r = await setFlagStatus(turnOff.key, "OFF");
    setBusy(false);
    if (r.ok) {
      closeTurnOff();
      toast.success("Flag turned off");
    } else {
      toast.error(r.message ?? "Could not change the status");
    }
  }

  function closeCreate() {
    setCreating(false);
    setName("");
    setKey("");
    setKeyEdited(false);
    setDescription("");
  }

  async function create() {
    const finalKey = key || slugify(name);
    if (!name.trim() || !finalKey || busy) return;
    if (flags.some((f) => f.key === finalKey)) {
      toast.error("A flag with this key already exists");
      return;
    }
    setBusy(true);
    const r = await addFlag(name.trim(), finalKey, description.trim());
    setBusy(false);
    if (r.ok) {
      closeCreate();
      toast.success("Feature flag created");
    } else {
      toast.error(r.status === 409 ? "A flag with this key already exists" : r.message ?? "Could not create the flag");
    }
  }

  function openEdit(flag: Flag) {
    setEditing(flag);
    setEditName(flag.name);
    setEditDescription(flag.description ?? "");
  }

  async function saveEdit() {
    if (!editing || !editName.trim() || busy) return;
    setBusy(true);
    const r = await updateFlag(editing.key, editName.trim(), editDescription.trim());
    setBusy(false);
    if (r.ok) {
      setEditing(null);
      toast.success("Flag updated");
    } else {
      toast.error(r.message ?? "Could not update the flag");
    }
  }

  async function confirmDelete() {
    if (!toDelete || busy) return;
    setBusy(true);
    const r = await deleteFlag(toDelete.key);
    setBusy(false);
    if (r.ok) {
      setToDelete(null);
      toast.success("Flag deleted");
    } else {
      toast.error(r.message ?? "Could not delete the flag");
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 sm:px-8 sm:py-10">
      <PageHead
        title="Feature flags"
        description={`Control what users see in the ${envName} environment.`}
        action={
          <Button onClick={() => setCreating(true)} disabled={!hasProject}>
            <Plus className="size-[18px]" strokeWidth={1.5} /> Create flag
          </Button>
        }
      />

      <div className="overflow-hidden rounded-2xl border bg-background">
        <div className="flex flex-wrap items-center gap-3 border-b p-4">
          <div className="relative min-w-52 flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search flags…"
              aria-label="Search flags"
              className="h-10 pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-10 w-40" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="ON">On</SelectItem>
              <SelectItem value="OFF">Off</SelectItem>
              <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="px-6 py-16 text-center text-sm text-muted-foreground">Loading flags…</div>
        ) : !hasProject ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <h2 className="text-lg font-semibold">No active project</h2>
            <p className="mt-1 text-sm text-muted-foreground">Choose a project first, then its flags will appear here.</p>
            <Button asChild className="mt-5">
              <Link href="/projects">Go to projects</Link>
            </Button>
          </div>
        ) : filtered.length ? (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-6">Flag</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Rollout</TableHead>
                <TableHead>Last changed</TableHead>
                <TableHead className="pr-6 text-right">Enabled</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((flag) => (
                <TableRow key={flag.key}>
                  <TableCell className="pl-6">
                    <Link href={`/flags/${flag.key}`} className="group block">
                      <b className="block font-medium group-hover:underline">{flag.name}</b>
                      <small className="text-xs text-muted-foreground">{flag.key}</small>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <StatusBadge tone={tone[flag.status]}>{flag.status}</StatusBadge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                        <span className="block h-full rounded-full bg-primary" style={{ width: `${flag.rollout}%` }} />
                      </div>
                      <b className="w-10 text-sm font-medium">{flag.rollout}%</b>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground" title={parseServerDate(flag.updatedAt)?.toLocaleString()}>
                    {flag.changed}
                  </TableCell>
                  <TableCell className="pr-6">
                    <div className="flex items-center justify-end gap-3">
                      <Switch
                        aria-label={`Toggle ${flag.name}`}
                        checked={flag.status === "ON"}
                        onCheckedChange={(value) => (value ? turnOn(flag) : setTurnOff(flag))}
                      />
                      <b className="w-8 text-xs font-semibold text-muted-foreground">{flag.status === "ON" ? "ON" : "OFF"}</b>
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={`Actions for ${flag.name}`}>
                            <MoreHorizontal className="size-[18px]" strokeWidth={1.5} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openEdit(flag)}>
                            <Pencil className="size-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onSelect={() => setToDelete(flag)}
                          >
                            <Trash2 className="size-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : flags.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <h2 className="text-lg font-semibold">No flags yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">Create your first feature flag for this project.</p>
            <Button className="mt-5" onClick={() => setCreating(true)}>
              <Plus className="size-[18px]" strokeWidth={1.5} /> Create flag
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
              <Search className="size-5 text-muted-foreground" strokeWidth={1.5} />
            </div>
            <h2 className="mt-4 text-lg font-semibold">No flags found</h2>
            <p className="mt-1 text-sm text-muted-foreground">Try a different search, or create a new flag.</p>
            <Button variant="outline" className="mt-5" onClick={() => { setQuery(""); setStatusFilter("all"); }}>
              Clear search
            </Button>
          </div>
        )}
      </div>

      {/* Turn off confirmation */}
      <Dialog open={!!turnOff} onOpenChange={(open) => !open && closeTurnOff()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Turn off “{turnOff?.name}”?</DialogTitle>
            <DialogDescription className="sr-only">Confirm turning this flag off.</DialogDescription>
          </DialogHeader>
          <div className="flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">!</span>
            <p>Users will immediately receive the configured fallback experience. This change affects {envName}.</p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={understood} onCheckedChange={(v) => setUnderstood(v === true)} />
            I understand this affects live users
          </label>
          <DialogFooter>
            <Button variant="outline" onClick={closeTurnOff}>Cancel</Button>
            <Button variant="destructive" disabled={!understood || busy} onClick={confirmTurnOff}>Turn flag off</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create flag */}
      <Dialog open={creating} onOpenChange={(open) => !open && closeCreate()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create a feature flag</DialogTitle>
            <DialogDescription className="sr-only">Name your flag and choose its key.</DialogDescription>
          </DialogHeader>
          <form id="create-flag" onSubmit={(e) => { e.preventDefault(); create(); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="flag-name">Flag name</Label>
              <Input
                id="flag-name"
                autoFocus
                value={name}
                placeholder="e.g. New onboarding"
                onChange={(e) => {
                  setName(e.target.value);
                  if (!keyEdited) setKey(slugify(e.target.value));
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="flag-key">Flag key</Label>
              <Input
                id="flag-key"
                value={key}
                placeholder="new-onboarding"
                onChange={(e) => {
                  setKeyEdited(true);
                  setKey(slugify(e.target.value));
                }}
              />
              <p className="text-xs text-muted-foreground">Used by your app when evaluating this flag.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="flag-description">Description (optional)</Label>
              <Textarea
                id="flag-description"
                value={description}
                placeholder="What does this flag control?"
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={closeCreate}>Cancel</Button>
            <Button type="submit" form="create-flag" disabled={busy || !name.trim() || !(key || slugify(name))}>Create flag</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit flag */}
      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit flag</DialogTitle>
            <DialogDescription className="sr-only">Change the name and description of this flag.</DialogDescription>
          </DialogHeader>
          <form id="edit-flag" onSubmit={(e) => { e.preventDefault(); saveEdit(); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Flag name</Label>
              <Input id="edit-name" autoFocus value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Flag key</Label>
              <Input value={editing?.key ?? ""} disabled />
              <p className="text-xs text-muted-foreground">The key cannot be changed, your app uses it.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea id="edit-description" value={editDescription} onChange={(e) => setEditDescription(e.target.value)} />
            </div>
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" form="edit-flag" disabled={busy || !editName.trim()}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete flag */}
      <Dialog open={!!toDelete} onOpenChange={(open) => !open && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete “{toDelete?.name}”?</DialogTitle>
            <DialogDescription>
              This permanently removes the flag from every environment. This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>Cancel</Button>
            <Button variant="destructive" disabled={busy} onClick={confirmDelete}>Delete flag</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}