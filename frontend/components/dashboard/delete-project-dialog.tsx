"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/api";

export function DeleteProjectDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [typed, setTyped] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  // À chaque ouverture : on relit le projet actif et on vide la saisie.
  useEffect(() => {
    if (open) {
      setName(localStorage.getItem("switchboard.projectName") ?? "");
      setTyped("");
    }
  }, [open]);

  async function confirmDelete() {
    const id = localStorage.getItem("switchboard.projectId");
    if (!id) {
      toast.error("No active project");
      return;
    }
    setBusy(true);
    try {
      const res = await apiFetch(`/projects/${id}`, { method: "DELETE" });
      if (res.ok) {
        localStorage.removeItem("switchboard.projectId");
        localStorage.removeItem("switchboard.projectName");
        window.dispatchEvent(new Event("switchboard:project"));
        toast.success("Project deleted");
        onOpenChange(false);
        router.push("/projects");
      } else {
        toast.error((await res.text()) || "Couldn't delete the project");
      }
    } catch {
      toast.error("Server unreachable");
    } finally {
      setBusy(false);
    }
  }

  const canDelete = name !== "" && typed === name && !busy;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{name ? `Delete ${name}?` : "No active project"}</DialogTitle>
          <DialogDescription>
            {name
              ? "This permanently deletes the project, its flags, environments, API keys and history. This can't be undone."
              : "Choose a project with Apply on the Projects page first."}
          </DialogDescription>
        </DialogHeader>
        {name && (
          <div className="space-y-2">
            <Label htmlFor="del-confirm">Type &quot;{name}&quot; to continue</Label>
            <Input id="del-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="destructive" disabled={!canDelete} onClick={confirmDelete}>
            Delete project
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}