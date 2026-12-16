"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ListFilter, Loader2, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { RuleDialog } from "@/components/dashboard/rule-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUser } from "@/components/user-provider";
import { API } from "@/lib/api";
import type { Environment } from "@/lib/flags";

type Rule = {
  id: number;
  position: number;
  attribute: string;
  operator: string;
  value: string;
  effect: "ON" | "OFF";
};

export function FlagRulesPanel({
  flagKey,
  flagName,
  environment,
}: {
  flagKey: string;
  flagName: string;
  environment: Environment;
}) {
  const { authenticatedFetch } = useUser();
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [movingId, setMovingId] = useState<number | null>(null);
  const [movingDirection, setMovingDirection] = useState<"up" | "down" | null>(null);

  const loadRules = useCallback(async (signal?: AbortSignal) => {
    const projectId = localStorage.getItem("switchboard.projectId");
    if (!projectId) {
      setLoadError("Select a project to manage its rules.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError("");
    try {
      const url = `${API}/flags/${encodeURIComponent(flagKey)}/rules?env=${environment}&projectId=${encodeURIComponent(projectId)}`;
      const response = await authenticatedFetch(url, { cache: "no-store", signal });
      if (!response.ok) throw new Error((await response.text()) || "Could not load rules");
      const data = (await response.json()) as Rule[];
      if (!signal?.aborted) setRules(data);
    } catch (error) {
      if (!signal?.aborted) {
        setLoadError(error instanceof Error ? error.message : "Could not load rules");
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [authenticatedFetch, environment, flagKey]);

  useEffect(() => {
    const controller = new AbortController();
    void loadRules(controller.signal);
    return () => controller.abort();
  }, [loadRules]);

  async function deleteRule(rule: Rule) {
    const projectId = localStorage.getItem("switchboard.projectId");
    if (!projectId || deletingId !== null) return;
    setDeletingId(rule.id);
    try {
      const url = `${API}/flags/${encodeURIComponent(flagKey)}/rules/${rule.id}?env=${environment}&projectId=${encodeURIComponent(projectId)}`;
      const response = await authenticatedFetch(url, { method: "DELETE" });
      if (!response.ok) throw new Error((await response.text()) || "Could not delete rule");
      setRules((current) => current.filter((item) => item.id !== rule.id));
      toast.success("Rule deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete rule");
    } finally {
      setDeletingId(null);
    }
  }

  async function moveRule(rule: Rule, direction: "up" | "down") {
    const projectId = localStorage.getItem("switchboard.projectId");
    if (!projectId || movingId !== null || deletingId !== null) {
      if (!projectId) toast.error("Select a project to manage its rules.");
      return;
    }

    setMovingId(rule.id);
    setMovingDirection(direction);
    try {
      const url = `${API}/flags/${encodeURIComponent(flagKey)}/rules/${rule.id}/move?env=${environment}&projectId=${encodeURIComponent(projectId)}&direction=${direction}`;
      const response = await authenticatedFetch(url, { method: "POST" });
      if (!response.ok) throw new Error((await response.text()) || "Could not update rule priority");
      const updatedRules = (await response.json()) as Rule[];
      setRules(updatedRules);
      toast.success("Rule priority updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update rule priority");
    } finally {
      setMovingId(null);
      setMovingDirection(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ListFilter className="size-5" strokeWidth={1.5} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-semibold tracking-tight">Targeting rules</h2>
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                {environment.toUpperCase()}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {flagName} · Choose which users receive the new experience.
            </p>
          </div>
        </div>
        <Button onClick={() => { setEditingRule(null); setAdding(true); }}>
          <Plus className="size-4" /> Add rule
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-background">
        {loading ? (
          <div className="px-5 py-12 text-center text-sm text-muted-foreground">Loading rules…</div>
        ) : loadError ? (
          <p role="alert" className="px-5 py-12 text-center text-sm text-destructive">{loadError}</p>
        ) : rules.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <ListFilter className="mx-auto size-8 text-muted-foreground/60" strokeWidth={1.5} />
            <h3 className="mt-3 text-base font-semibold">No targeting rules yet</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Add a rule to target users by attributes such as country or plan. Without rules, an enabled flag is ON for everyone.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b bg-muted/20 px-5 py-3 text-xs text-muted-foreground">
              <span>{rules.length} {rules.length === 1 ? "rule" : "rules"}</span>
              <span>Evaluated in priority order</span>
            </div>
            <Table className="min-w-[680px]">
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="w-40 pl-5 text-xs uppercase tracking-wide text-muted-foreground">Priority</TableHead>
                  <TableHead className="text-xs uppercase tracking-wide text-muted-foreground">Match condition</TableHead>
                  <TableHead className="w-32 text-xs uppercase tracking-wide text-muted-foreground">Result</TableHead>
                  <TableHead className="w-36 pr-5 text-right text-xs uppercase tracking-wide text-muted-foreground">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rules.map((rule, index) => (
                  <TableRow key={rule.id} className="group">
                    <TableCell className="pl-5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 items-center justify-center rounded-lg border bg-background font-mono text-sm font-semibold tabular-nums">
                          {index + 1}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {index === 0 ? "Runs first" : "In order"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="font-semibold text-foreground">{rule.attribute}</code>
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {rule.operator}
                        </span>
                        <span className="max-w-[260px] break-all rounded-md border bg-background px-2 py-1 font-mono text-xs">
                          {rule.value}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className={rule.effect === "ON"
                        ? "inline-flex rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400"
                        : "inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground"}>
                        {rule.effect}
                      </span>
                    </TableCell>
                    <TableCell className="pr-5">
                      <div className="flex justify-end gap-1">
                        <div role="group" aria-label={`Change priority for ${rule.attribute} rule`} className="flex">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-muted-foreground"
                            aria-label={`Move ${rule.attribute} rule up`}
                            title="Move up"
                            disabled={index === 0 || movingId !== null || deletingId !== null}
                            onClick={() => { void moveRule(rule, "up"); }}
                          >
                            {movingId === rule.id && movingDirection === "up"
                              ? <Loader2 className="size-4 animate-spin" />
                              : <ArrowUp className="size-4" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-muted-foreground"
                            aria-label={`Move ${rule.attribute} rule down`}
                            title="Move down"
                            disabled={index === rules.length - 1 || movingId !== null || deletingId !== null}
                            onClick={() => { void moveRule(rule, "down"); }}
                          >
                            {movingId === rule.id && movingDirection === "down"
                              ? <Loader2 className="size-4 animate-spin" />
                              : <ArrowDown className="size-4" />}
                          </Button>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="text-muted-foreground"
                              aria-label={`More actions for ${rule.attribute} rule`}
                              disabled={deletingId !== null || movingId !== null}
                            >
                              {deletingId === rule.id
                                ? <Loader2 className="size-4 animate-spin" />
                                : <MoreHorizontal className="size-4" />}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => { setEditingRule(rule); setAdding(true); }}>
                              <Pencil className="size-4" /> Edit rule
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              disabled={deletingId !== null || movingId !== null}
                              onSelect={() => { void deleteRule(rule); }}
                            >
                              <Trash2 className="size-4" /> Delete rule
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-dashed bg-muted/20 px-4 py-3.5">
        <ListFilter className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
        <p className="text-sm leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">Priority matters.</span> Rules run from top to bottom; the first match wins.
          Use the arrows to change order. If no rule matches, the result is OFF. Rules only apply while the flag is ON.
        </p>
      </div>

      <RuleDialog
        open={adding}
        onOpenChange={(open) => {
          setAdding(open);
          if (!open) setEditingRule(null);
        }}
        flagKey={flagKey}
        flagName={flagName}
        environment={environment}
        rule={editingRule}
        onSaved={() => { void loadRules(); }}
      />
    </div>
  );
}
