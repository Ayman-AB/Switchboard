"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, History as HistoryIcon, Search } from "lucide-react";

import { useDashboard } from "@/components/dashboard/dashboard-provider";
import { PageHead } from "@/components/dashboard/page-head";
import { useUser } from "@/components/user-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { API } from "@/lib/api";

type Day = "Today" | "Yesterday" | "Earlier";
type Entry = {
  id: number;
  projectName: string;
  actor: string;
  action: string;
  flagName: string;
  flagKey: string;
  createdAt: string;
  beforeState: string | null;
  afterState: string | null;
};

const HISTORY_URL = `${API}/history`;

const days: Day[] = ["Today", "Yesterday", "Earlier"];

function getDay(createdAt: string): Day {
  const date = new Date(createdAt);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date >= today) return "Today";
  if (date >= yesterday) return "Yesterday";
  return "Earlier";
}

function getInitials(actor: string) {
  return actor
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export default function HistoryPage() {
  const { env } = useDashboard();
  const { authenticatedFetch } = useUser();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [flagFilter, setFlagFilter] = useState("all");
  const [memberFilter, setMemberFilter] = useState("all");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");

    authenticatedFetch(`${HISTORY_URL}?environment=${env}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error((await response.text()) || "Could not load flag history");
        }
        return (await response.json()) as Entry[];
      })
      .then((history) => {
        if (!cancelled) setEntries(history);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : "Could not load flag history");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authenticatedFetch, env]);

  const flagOptions = Array.from(new Map(entries.map((entry) => [entry.flagKey, entry.flagName])));
  const memberOptions = Array.from(new Set(entries.map((entry) => entry.actor)));

  const filtered = entries.filter((e) => {
    const text = `${e.actor} ${e.action} ${e.projectName} ${e.flagName} ${e.beforeState ?? ""} ${e.afterState ?? ""}`.toLowerCase();
    return (
      text.includes(query.toLowerCase()) &&
      (flagFilter === "all" || e.flagKey === flagFilter) &&
      (memberFilter === "all" || e.actor === memberFilter)
    );
  });

  const clearFilters = () => { setQuery(""); setFlagFilter("all"); setMemberFilter("all"); };

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 sm:px-8 sm:py-10">
      <PageHead title="History" description={`Review changes made in ${env.toUpperCase()} across your projects.`} />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" strokeWidth={1.5} />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search history…" aria-label="Search history" className="h-10 bg-background pl-10" />
        </div>
        <Select value={flagFilter} onValueChange={setFlagFilter}>
          <SelectTrigger className="h-10 w-44 bg-background" aria-label="Filter by flag"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All flags</SelectItem>
            {flagOptions.map(([key, name]) => <SelectItem key={key} value={key}>{name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={memberFilter} onValueChange={setMemberFilter}>
          <SelectTrigger className="h-10 w-48 bg-background" aria-label="Filter by team member"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All team members</SelectItem>
            {memberOptions.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <p className="rounded-2xl border bg-background p-8 text-center text-sm text-muted-foreground">Loading flag history…</p>
      ) : loadError ? (
        <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center text-sm text-destructive">{loadError}</p>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed bg-background px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted"><HistoryIcon className="size-5 text-muted-foreground" strokeWidth={1.5} /></div>
          <h2 className="mt-4 text-lg font-semibold">{entries.length === 0 ? "No history yet" : "No changes found"}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{entries.length === 0 ? "Flag changes will appear here when they are recorded." : "Try a different search or filter."}</p>
          {entries.length > 0 && <Button variant="outline" className="mt-5" onClick={clearFilters}>Clear filters</Button>}
        </div>
      ) : (
        <div className="space-y-6">
          {days.map((day) => {
            const rows = filtered.filter((e) => getDay(e.createdAt) === day);
            if (!rows.length) return null;
            return (
              <section key={day} aria-label={day}>
                <div className="mb-3 flex items-center gap-3 text-sm font-medium text-muted-foreground"><span>{day}</span><span className="h-px flex-1 bg-border" /></div>
                <div className="divide-y overflow-hidden rounded-2xl border bg-background">
                  {rows.map((row) => {
                    const time = new Date(row.createdAt).toLocaleString();
                    return (
                      <div key={row.id} className="flex flex-wrap items-start gap-4 p-5">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{getInitials(row.actor)}</div>
                        <div className="min-w-0 flex-1 space-y-1.5 text-sm">
                          <div>
                            <b className="font-semibold">{row.actor}</b> {row.action.toLowerCase().replace(/_/g, " ")} on{" "}
                            <Link href={`/flags/${row.flagKey}`} className="font-medium text-primary hover:underline">{row.flagName}</Link>
                            <span className="text-muted-foreground"> in {row.projectName}</span>
                          </div>
                          <span className="block text-xs text-muted-foreground" title={time}>{time}</span>
                          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                            <span className="rounded-md bg-destructive/10 px-2 py-1 font-mono text-destructive">− {row.beforeState ?? "—"}</span>
                            <ArrowRight className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                            <span className="rounded-md bg-emerald-500/10 px-2 py-1 font-mono text-emerald-700 dark:text-emerald-400">+ {row.afterState ?? "—"}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}