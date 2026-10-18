"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, History as HistoryIcon, Search } from "lucide-react";
import { toast } from "sonner";

import { PageHead } from "@/components/dashboard/page-head";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Day = "Today" | "Yesterday" | "Earlier";
type Entry = {
  id: string;
  initials: string;
  name: string;
  action: string;
  flag: { name: string; key: string };
  day: Day;
  time: string;
  before: string;
  after: string;
};

// async function getHistory(){
//     const response = axios.get("http://localhost/getHistory", );
    
// }

const NEW_CHECKOUT = { name: "New checkout", key: "new-checkout" };

const seed: Entry[] = [
  { id: "1", initials: "AM", name: "Alex Morgan", action: "Changed rollout", flag: NEW_CHECKOUT, day: "Today", time: "Today at 10:42 AM", before: "5%", after: "10%" },
  { id: "2", initials: "SK", name: "Sam Kim", action: "Turned flag off", flag: { name: "Referral program", key: "referral-program" }, day: "Today", time: "Today at 9:15 AM", before: "ON", after: "OFF" },
  { id: "3", initials: "JL", name: "Jamie Lee", action: "Added targeting rule", flag: NEW_CHECKOUT, day: "Yesterday", time: "Yesterday at 4:18 PM", before: "No rule", after: "country is US → New version" },
  { id: "4", initials: "JL", name: "Jamie Lee", action: "Changed rollout", flag: { name: "Annual plans", key: "annual-plans" }, day: "Earlier", time: "Nov 15 at 11:30 AM", before: "25%", after: "50%" },
  { id: "5", initials: "AM", name: "Alex Morgan", action: "Turned flag on", flag: NEW_CHECKOUT, day: "Earlier", time: "Nov 14 at 9:03 AM", before: "OFF", after: "ON" },
  { id: "6", initials: "SK", name: "Sam Kim", action: "Updated fallback message", flag: NEW_CHECKOUT, day: "Earlier", time: "Nov 12 at 2:26 PM", before: "Temporarily unavailable", after: "We'll be right back" },
];

const days: Day[] = ["Today", "Yesterday", "Earlier"];

export default function HistoryPage() {
  const [entries, setEntries] = useState(seed);
  const [query, setQuery] = useState("");
  const [flagFilter, setFlagFilter] = useState("all");
  const [memberFilter, setMemberFilter] = useState("all");
  const [rollback, setRollback] = useState<Entry | null>(null);

  const flagOptions = Array.from(new Map(entries.map((e) => [e.flag.key, e.flag.name])));
  const memberOptions = Array.from(new Set(entries.map((e) => e.name)));

  const filtered = entries.filter((e) => {
    const text = `${e.name} ${e.action} ${e.flag.name} ${e.before} ${e.after}`.toLowerCase();
    return (
      text.includes(query.toLowerCase()) &&
      (flagFilter === "all" || e.flag.key === flagFilter) &&
      (memberFilter === "all" || e.name === memberFilter)
    );
  });

  function confirmRollback() {
    if (!rollback) return;
    setEntries((prev) => [
      { id: crypto.randomUUID(), initials: "AM", name: "Alex Morgan", action: "Rolled back a change", flag: rollback.flag, day: "Today", time: "Just now", before: rollback.after, after: rollback.before },
      ...prev,
    ]);
    setRollback(null);
    toast.success("Change rolled back successfully");
  }

  const clearFilters = () => { setQuery(""); setFlagFilter("all"); setMemberFilter("all"); };

  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-6 px-4 py-8 sm:px-8 sm:py-10">
      <PageHead title="History" description="Review every change made in Northstar Production." />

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

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed bg-background px-6 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted"><HistoryIcon className="size-5 text-muted-foreground" strokeWidth={1.5} /></div>
          <h2 className="mt-4 text-lg font-semibold">No changes found</h2>
          <p className="mt-1 text-sm text-muted-foreground">Try a different search or filter.</p>
          <Button variant="outline" className="mt-5" onClick={clearFilters}>Clear filters</Button>
        </div>
      ) : (
        <div className="space-y-6">
          {days.map((day) => {
            const rows = filtered.filter((e) => e.day === day);
            if (!rows.length) return null;
            return (
              <section key={day} aria-label={day}>
                <div className="mb-3 flex items-center gap-3 text-sm font-medium text-muted-foreground"><span>{day}</span><span className="h-px flex-1 bg-border" /></div>
                <div className="divide-y overflow-hidden rounded-2xl border bg-background">
                  {rows.map((row) => (
                    <div key={row.id} className="flex flex-wrap items-start gap-4 p-5">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{row.initials}</div>
                      <div className="min-w-0 flex-1 space-y-1.5 text-sm">
                        <div>
                          <b className="font-semibold">{row.name}</b> {row.action.toLowerCase()} on{" "}
                          <Link href={`/flags/${row.flag.key}`} className="font-medium text-primary hover:underline">{row.flag.name}</Link>
                        </div>
                        <span className="block text-xs text-muted-foreground" title="December 16, 2025 at 10:42:08 AM UTC">{row.time}</span>
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                          <span className="rounded-md bg-destructive/10 px-2 py-1 font-mono text-destructive">− {row.before}</span>
                          <ArrowRight className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                          <span className="rounded-md bg-emerald-500/10 px-2 py-1 font-mono text-emerald-700 dark:text-emerald-400">+ {row.after}</span>
                        </div>
                      </div>
                      <Button variant="outline" onClick={() => setRollback(row)}>Roll back to this</Button>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Dialog open={!!rollback} onOpenChange={(o) => !o && setRollback(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Roll back this change?</DialogTitle>
            <DialogDescription>
              This will restore <b className="text-foreground">{rollback?.flag.name}</b> to its state at {rollback?.time}. A new history entry will be created.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-muted/40 p-4 text-sm">
            <span className="text-muted-foreground">Current</span><b>{rollback?.after}</b>
            <ArrowRight className="size-4 text-muted-foreground" strokeWidth={1.5} />
            <span className="text-muted-foreground">Restore</span><b>{rollback?.before}</b>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRollback(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmRollback}>Roll back change</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}