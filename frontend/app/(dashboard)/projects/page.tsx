"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, FolderKanban, Plus, Trash2 } from "lucide-react";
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
import { apiFetch, form } from "@/lib/api";
import { cn } from "@/lib/utils";

type Project = {
  id: number;
  name: string;
  description: string | null;
  flags: number;
  environments: number;
  updatedAt: string | null;
};

const SELECTED_KEY = "switchboard.projectId";
const tones = [
  "bg-primary/10 text-primary",
  "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
];

function formatUpdated(iso: string | null) {
  if (!iso) return "";
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "Updated just now";
  if (mins < 60) return `Updated ${mins} min ago`;
  if (mins < 1440) return `Updated ${Math.round(mins / 60)} h ago`;
  return `Updated ${Math.round(mins / 1440)} d ago`;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<Project | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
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
    const saved = localStorage.getItem(SELECTED_KEY);
    if (saved) setSelectedId(Number(saved));
    load();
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
      load();
    } else {
      toast.error((await res.text()) || "Could not create project");
    }
  }

  async function apply(p: Project) {
    const res = await apiFetch(`/projects/${p.id}/select`, { method: "POST" });
    if (res.ok) {
      localStorage.setItem(SELECTED_KEY, String(p.id));
      localStorage.setItem("switchboard.projectName", p.name);
      window.dispatchEvent(new Event("switchboard:project"));
      setSelectedId(p.id);
      toast.success(`${p.name} is now the active project`);
    } else {
      toast.error("Could not select project");
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    const res = await apiFetch(`/projects/${toDelete.id}`, { method: "DELETE" });
    if (res.ok) {
      if (selectedId === toDelete.id) {
        localStorage.removeItem(SELECTED_KEY);
        localStorage.removeItem("switchboard.projectName");
        window.dispatchEvent(new Event("switchboard:project"));
        setSelectedId(null);
      }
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
        description="Organize flags and environments for each application."
        action={<Button onClick={openCreate}><Plus className="size-[18px]" strokeWidth={1.5} /> Create project</Button>}
      />

      <div className="text-sm text-muted-foreground">
        {loading ? "Loading…" : empty ? "No projects" : `${projects.length} project${projects.length === 1 ? "" : "s"}`}
      </div>

      {empty ? (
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
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p, i) => (
            <article
              key={p.id}
              className={cn(
                "flex flex-col rounded-2xl border bg-background p-6 transition-shadow hover:shadow-md",
                selectedId === p.id && "border-primary ring-1 ring-primary"
              )}
            >
              <div className="flex items-start justify-between">
                <span className={cn("flex size-12 items-center justify-center rounded-xl text-lg font-semibold", tones[i % tones.length])}>
                  {p.name[0].toUpperCase()}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="-mr-2 -mt-1 size-8"
                  aria-label={`Delete ${p.name}`}
                  onClick={() => setToDelete(p)}
                >
                  <Trash2 className="size-5" strokeWidth={1.5} />
                </Button>
              </div>
              <h2 className="mt-4 text-lg font-semibold">{p.name}</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">{p.description || "No description"}</p>
              <div className="mt-5 flex gap-5 text-sm text-muted-foreground">
                <span><b className="font-semibold text-foreground">{p.flags}</b> flags</span>
                <span><b className="font-semibold text-foreground">{p.environments}</b> environments</span>
              </div>
              <div className="mt-5 flex items-center justify-between border-t pt-4 text-xs text-muted-foreground">
                <small>{formatUpdated(p.updatedAt)}</small>
                <Button size="sm" variant={selectedId === p.id ? "secondary" : "outline"} onClick={() => apply(p)}>
                  {selectedId === p.id ? <><Check className="size-4" /> Active</> : "Apply"}
                </Button>
              </div>
            </article>
          ))}
        </div>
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
