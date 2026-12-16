"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiFetch, form } from "@/lib/api";
import type { Environment } from "@/lib/flags";

export type RuleDialogRule = {
  id: number;
  attribute: string;
  operator: string;
  value: string;
  effect: "ON" | "OFF";
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  flagKey: string;
  flagName: string;
  environment: Environment;
  rule?: RuleDialogRule | null;
  onSaved?: () => void;
};

export function RuleDialog({ open, onOpenChange, flagKey, flagName, environment, rule, onSaved }: Props) {
  const [attribute, setAttribute] = useState("");
  const [value, setValue] = useState("");
  const [effect, setEffect] = useState<"ON" | "OFF">("ON");
  const [saving, setSaving] = useState(false);
  const editing = rule !== null && rule !== undefined;

  useEffect(() => {
    if (open) {
      setAttribute(rule?.attribute ?? "");
      setValue(rule?.value ?? "");
      setEffect(rule?.effect ?? "ON");
    }
  }, [open, rule]);

  async function saveRule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const projectId = localStorage.getItem("switchboard.projectId");
    if (!projectId || saving) {
      if (!projectId) toast.error("Select a project before managing its rules");
      return;
    }

    setSaving(true);
    try {
      const rulePath = rule ? `/${rule.id}` : "";
      const path = `/flags/${encodeURIComponent(flagKey)}/rules${rulePath}?env=${environment}&projectId=${encodeURIComponent(projectId)}`;
      const response = await apiFetch(path, {
        method: editing ? "PUT" : "POST",
        body: form({ attribute: attribute.trim(), operator: "is", value: value.trim(), effect }),
      });
      if (!response.ok) {
        throw new Error((await response.text()) || `Could not ${editing ? "update" : "add"} rule`);
      }

      toast.success(editing ? "Rule updated" : `Rule added to ${flagName}`);
      onOpenChange(false);
      onSaved?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Could not ${editing ? "update" : "add"} rule`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit targeting rule" : "Add targeting rule"}</DialogTitle>
          <DialogDescription>
            {editing ? "Update" : "Add"} a condition for <b>{flagName}</b> in {environment === "dev" ? "Development" : "Production"}.
          </DialogDescription>
        </DialogHeader>
        <form id="targeting-rule-form" onSubmit={(event) => { void saveRule(event); }} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="rule-attribute">User attribute</Label>
              <Input
                id="rule-attribute"
                autoFocus
                maxLength={50}
                value={attribute}
                onChange={(event) => setAttribute(event.target.value)}
                placeholder="e.g. country"
                required
              />
              <p className="text-xs text-muted-foreground">Must match a field sent in the user object.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="rule-value">Matches value</Label>
              <Input
                id="rule-value"
                maxLength={500}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="e.g. US"
                required
              />
              <p className="text-xs text-muted-foreground">Text comparison ignores letter case.</p>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="rule-effect">Then return</Label>
            <Select
              value={effect}
              onValueChange={(next) => {
                if (next === "ON" || next === "OFF") setEffect(next);
              }}
            >
              <SelectTrigger id="rule-effect" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ON">ON — show the new experience</SelectItem>
                <SelectItem value="OFF">OFF — keep the default experience</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="rounded-lg bg-muted/50 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
            Rules apply only while the flag is ON. They run in priority order; the first match wins, and no match returns OFF. Adjust priority from the rules list.
          </p>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancel</Button>
          <Button type="submit" form="targeting-rule-form" disabled={!attribute.trim() || !value.trim() || saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Save rule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
