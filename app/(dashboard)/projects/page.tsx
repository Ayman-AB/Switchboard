"use client";

import { useState } from "react";
import { FolderKanban, MoreHorizontal, Plus } from "lucide-react";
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
import { cn } from "@/lib/utils";

type Project = { id: string; name: string; description: string; flags: number; environments: number; updated: string; tone: string };

const initialProjects: Project[] = [
  { id: "northstar", name: "Northstar", description: "Customer web application", flags: 12, environments: 2, updated: "Updated 8 min ago", tone: "bg-primary/10 text-primary" },
  { id: "atlas", name: "Atlas mobile", description: "iOS and Android applications", flags: 7, environments: 2, updated: "Updated yesterday", tone: "bg-violet-500/10 text-violet-600 dark:text-violet-400" },
];

export default function ProjectsPage() {
  const [projects, setProjects] = useState(initialProjects);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const empty = projects.length === 0;

  function create() {
    if (!name.trim()) return;
    setProjects((p) => [
      ...p,
      { id: crypto.randomUUID(), name: name.trim(), description: description.trim() || "No description", flags: 0, environments: 2, updated: "Updated just now", tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
    ]);
    setCreating(false);
    setName("");
    setDescription("");
    toast.success("Project created successfully");
  }

  const openCreate = () => setCreating(true);

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 sm:px-8 sm:py-10">
      <PageHead
        title="Projects"
        description="Organize flags and environments for each application."
        action={<Button onClick={openCreate}><Plus className="size-[18px]" strokeWidth={1.5} /> Create project</Button>}
      />

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{empty ? "No projects" : `${projects.length} project${projects.length === 1 ? "" : "s"}`}</span>
        <button className="underline-offset-4 hover:text-foreground hover:underline" onClick={() => setProjects(empty ? initialProjects : [])}>
          {empty ? "Show default state" : "Preview empty state"}
        </button>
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
          {projects.map((p) => (
            <article key={p.id} className="flex flex-col rounded-2xl border bg-background p-6 transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between">
                <span className={cn("flex size-12 items-center justify-center rounded-xl text-lg font-semibold", p.tone)}>
                  {p.name[0].toUpperCase()}
                </span>
                <Button variant="ghost" size="icon" className="-mr-2 -mt-1 size-8" aria-label={`${p.name} options`}>
                  <MoreHorizontal className="size-5" strokeWidth={1.5} />
                </Button>
              </div>
              <h2 className="mt-4 text-lg font-semibold">{p.name}</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">{p.description}</p>
              <div className="mt-5 flex gap-5 text-sm text-muted-foreground">
                <span><b className="font-semibold text-foreground">{p.flags}</b> flags</span>
                <span><b className="font-semibold text-foreground">{p.environments}</b> environments</span>
              </div>
              <div className="mt-5 flex items-center justify-between border-t pt-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-emerald-500" /> Production healthy</span>
                <small>{p.updated}</small>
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
    </div>
  );
}