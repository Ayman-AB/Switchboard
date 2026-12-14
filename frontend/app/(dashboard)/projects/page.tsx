"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FolderKanban, FolderOpen, KeyRound, Loader2, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { PageHead } from "@/components/dashboard/page-head";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiFetch, form } from "@/lib/api";

type Project = {
  id: number;
  name: string;
  description: string | null;
  flags: number;
  environments: number;
  updatedAt: string | null;
};

const SELECTED_KEY = "switchboard.projectId";

function formatUpdated(iso: string | null) {
  if (!iso) return "";
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "Updated just now";
  if (mins < 60) return `Updated ${mins} min ago`;
  if (mins < 1440) return `Updated ${Math.round(mins / 60)} h ago`;
  return `Updated ${Math.round(mins / 1440)} d ago`;
}

export default function ProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<Project | null>(null);
  const [editing, setEditing] = useState<Project | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const empty = !loading && projects.length === 0;

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/projects");
      if (res.ok) setProjects(await res.json());
      else toast.error("Could not load projects");
    } catch {
      toast.error("Backend unreachable");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const syncSelected = () => {
      const saved = localStorage.getItem(SELECTED_KEY);
      setSelectedId(saved ? Number(saved) : null);
    };
    syncSelected();
    void load();
    window.addEventListener("switchboard:project", syncSelected);
    return () => window.removeEventListener("switchboard:project", syncSelected);
  }, [load]);

  async function create() {
    if (!name.trim()) return;
    const res = await apiFetch("/projects", {
      method: "POST",
      body: form({ name: name.trim(), description: description.trim() }),
    });
    if (res.ok) {
      setCreating(false);
      setName("");
      setDescription("");
      toast.success("Project created successfully");
      window.dispatchEvent(new Event("switchboard:project"));
      await load();
    } else {
      toast.error((await res.text()) || "Could not create project");
    }
  }

  async function navigateToProject(project: Project, destination: "/flags" | "/settings") {
    if (openingId !== null) return;
    setOpeningId(project.id);
    try {
      const res = await apiFetch(`/projects/${project.id}/select`, { method: "POST" });
      if (!res.ok) {
        throw new Error((await res.text()) || "Could not open project");
      }
      localStorage.setItem(SELECTED_KEY, String(project.id));
      localStorage.setItem("switchboard.projectName", project.name);
      setSelectedId(project.id);
      window.dispatchEvent(new Event("switchboard:project"));
      router.push(destination);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open project");
    } finally {
      setOpeningId(null);
    }
  }

  function startEdit(project: Project) {
    setEditing(project);
    setEditName(project.name);
    setEditDescription(project.description ?? "");
  }

  async function saveEdit() {
    if (!editing || !editName.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      const res = await apiFetch(`/projects/${editing.id}/update`, {
        method: "POST",
        body: form({ name: editName.trim(), description: editDescription.trim() }),
      });
      if (!res.ok) {
        throw new Error((await res.text()) || "Could not update project");
      }
      const updated = (await res.json()) as Project;
      setProjects((current) => current.map((project) => project.id === updated.id ? updated : project));
      if (selectedId === updated.id) {
        localStorage.setItem("switchboard.projectName", updated.name);
      }
      setEditing(null);
      toast.success("Project updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update project");
    } finally {
      setSavingEdit(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    const res = await apiFetch(`/projects/${toDelete.id}`, { method: "DELETE" });
    if (res.ok) {
      if (selectedId === toDelete.id) {
        localStorage.removeItem(SELECTED_KEY);
        localStorage.removeItem("switchboard.projectName");
        setSelectedId(null);
      }
      window.dispatchEvent(new Event("switchboard:project"));
      toast.success("Project deleted");
      setToDelete(null);
      load();
    } else {
      toast.error("Could not delete project");
    }
  }

  const openCreate = () => setCreating(true);

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 sm:px-8 sm:py-10">
      <PageHead
        title="Projects"
        description="Choose a project to open its feature flags."
        action={<Button onClick={openCreate}><Plus className="size-[18px]" strokeWidth={1.5} /> Create project</Button>}
      />

      {loading ? (
        <div className="rounded-2xl border bg-background px-6 py-14 text-center text-sm text-muted-foreground">
          Loading projects…
        </div>
      ) : empty ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed bg-background px-6 py-20 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-muted">
            <FolderKanban className="size-7 text-muted-foreground" strokeWidth={1.5} />
          </div>
          <h2 className="mt-5 text-xl font-semibold">Create your first project</h2>
          <p className="mt-2 max-w-sm text-muted-foreground">
            A project keeps feature flags, environments, and API keys together for one app.
          </p>
          <Button className="mt-6" onClick={openCreate}><Plus className="size-[18px]" strokeWidth={1.5} /> Create project</Button>
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border bg-background" aria-label="Your projects">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4">
            <h2 className="text-sm font-semibold">Your projects</h2>
            <span className="text-sm text-muted-foreground">
              {projects.length} project{projects.length === 1 ? "" : "s"}
            </span>
          </div>
          <Table className="min-w-[760px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-5">Project</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Flags</TableHead>
                <TableHead>Updated</TableHead>
                <TableHead className="pr-5 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((p) => {
                return (
                  <TableRow key={p.id}>
                    <TableCell className="pl-5">
                      <div className="flex min-w-48 items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <FolderKanban className="size-4" strokeWidth={1.5} />
                        </span>
                        <h3 className="truncate text-sm font-semibold">{p.name}</h3>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[280px] truncate text-muted-foreground" title={p.description ?? "No description"}>
                      {p.description || "No description"}
                    </TableCell>
                    <TableCell className="text-right font-medium">{p.flags}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatUpdated(p.updatedAt) || "—"}
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 shrink-0 text-muted-foreground"
                            disabled={openingId !== null}
                            aria-label={`Actions for ${p.name}`}
                          >
                            {openingId === p.id
                              ? <Loader2 className="size-4 animate-spin" />
                              : <MoreHorizontal className="size-4" />}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => { void navigateToProject(p, "/flags"); }}>
                            <FolderOpen className="size-4" /> Open project
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => { void navigateToProject(p, "/settings"); }}>
                            <KeyRound className="size-4" /> Manage API keys
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => startEdit(p)}>
                            <Pencil className="size-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onSelect={() => setToDelete(p)}
                          >
                            <Trash2 className="size-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </section>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create a project</DialogTitle>
            <DialogDescription className="sr-only">Name your project and add an optional description.</DialogDescription>
          </DialogHeader>
          <form id="create-project" onSubmit={(e) => { e.preventDefault(); create(); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="project-name">Project name</Label>
              <Input id="project-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Customer portal" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="project-desc">Description</Label>
              <Input id="project-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this project for?" />
              <p className="text-xs text-muted-foreground">A short note to help your team identify this project.</p>
            </div>
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreating(false)}>Cancel</Button>
            <Button type="submit" form="create-project" disabled={!name.trim()}>Create project</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit project</DialogTitle>
            <DialogDescription>Update the project name or description.</DialogDescription>
          </DialogHeader>
          <form id="edit-project" onSubmit={(event) => { event.preventDefault(); void saveEdit(); }} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-project-name">Project name</Label>
              <Input
                id="edit-project-name"
                autoFocus
                maxLength={100}
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-project-description">Description</Label>
              <Input
                id="edit-project-description"
                value={editDescription}
                onChange={(event) => setEditDescription(event.target.value)}
                placeholder="What is this project for?"
              />
            </div>
          </form>
          <DialogFooter>
            <Button variant="outline" disabled={savingEdit} onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" form="edit-project" disabled={!editName.trim() || savingEdit}>
              {savingEdit ? <><Loader2 className="size-4 animate-spin" /> Saving…</> : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {toDelete?.name}?</DialogTitle>
            <DialogDescription>
              This permanently deletes the project, its environments and all its flags. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete}>Delete project</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
