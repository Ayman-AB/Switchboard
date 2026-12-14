"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Check, Flag, KeyRound, Loader2, Wrench } from "lucide-react";

import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/switchboard/api";

type NextMaintenance = { startsAt: string; endsAt: string; message: string };
type Outcome = {
  status: number;
  variant: string | null;
  message: string;
  nextMaintenance: NextMaintenance | null;
  serverTime: string | null;
  latency: number;
};

const countries = [
  ["US", "United States"],
  ["CA", "Canada"],
  ["GB", "United Kingdom"],
  ["DE", "Germany"],
] as const;

export default function PlaygroundPage() {
  const [apiKey, setApiKey] = useState("");
  const [flagKey, setFlagKey] = useState("new-checkout");
  const [userId, setUserId] = useState("usr_1098");
  const [country, setCountry] = useState("US");
  const [plan, setPlan] = useState("Pro");
  const [loading, setLoading] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const envLabel = apiKey.startsWith("sb_prod_") ? "PRODUCTION" : apiKey.startsWith("sb_dev_") ? "DEVELOPMENT" : null;
  const canSubmit = apiKey.trim() !== "" && flagKey.trim() !== "" && !loading;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setOutcome(null);
    const started = performance.now();
    const user: Record<string, string> = { country, plan };
    if (userId.trim()) user.userId = userId.trim();
    try {
      const res = await fetch(`${API_URL}/evaluate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey.trim()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ flag: flagKey.trim(), user }),
      });
      let data: {
        variant?: string | null;
        message?: string;
        nextMaintenance?: NextMaintenance | null;
        serverTime?: string;
      } = {};
      try {
        data = await res.json();
      } catch {
        // Empty response bodies are possible for authentication errors.
      }
      setOutcome({
        status: res.status,
        variant: data.variant ?? null,
        message: data.message ?? (res.status === 401 ? "Invalid or missing API key" : "No message"),
        nextMaintenance: data.nextMaintenance ?? null,
        serverTime: data.serverTime ?? null,
        latency: Math.round(performance.now() - started),
      });
    } catch {
      setOutcome({
        status: 0,
        variant: null,
        message: "Cannot reach the API. Is the server running?",
        nextMaintenance: null,
        serverTime: null,
        latency: Math.round(performance.now() - started),
      });
    } finally {
      setLoading(false);
    }
  }

  const rawJson = outcome ? JSON.stringify({
    variant: outcome.variant,
    message: outcome.message,
    ...(outcome.nextMaintenance ? { nextMaintenance: outcome.nextMaintenance } : {}),
    ...(outcome.serverTime ? { serverTime: outcome.serverTime } : {}),
  }, null, 2) : "";

  return (
    <main className="mx-auto max-w-[1100px] px-4 py-8 sm:px-8 sm:py-10">
      <div className="mx-auto max-w-2xl text-center">
        <span className="text-xs font-semibold uppercase tracking-widest text-primary">Interactive client</span>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
          See a flag decision<br />as your app sees it.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Use a development API key to call the real evaluate API for a flag and sample user.
        </p>
      </div>

      <div className="mt-12 grid overflow-hidden rounded-2xl border bg-background shadow-sm md:grid-cols-2">
        <form onSubmit={submit} className="space-y-5 border-b p-6 sm:p-8 md:border-b-0 md:border-r">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-widest text-muted-foreground">REQUEST</span>
            {envLabel && <StatusBadge tone={envLabel === "PRODUCTION" ? "warning" : "neutral"}>{envLabel}</StatusBadge>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="api-key">API key</Label>
            <Input
              id="api-key"
              type="password"
              autoComplete="off"
              className="h-11 font-mono text-sm"
              placeholder="sb_dev_… or sb_prod_…"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Create one in <Link className="underline underline-offset-2" href="/settings">Settings → API keys</Link>.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="flag-key">Flag key</Label>
            <div className="flex h-11 items-center gap-2 rounded-md border bg-background px-3">
              <Flag className="size-5 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
              <input
                id="flag-key"
                value={flagKey}
                onChange={(e) => setFlagKey(e.target.value)}
                className="w-full bg-transparent font-mono text-sm outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="user-id">User ID</Label>
            <Input id="user-id" className="h-11" value={userId} onChange={(e) => setUserId(e.target.value)} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Country</Label>
              <Select value={country} onValueChange={setCountry}>
                <SelectTrigger className="h-11 w-full" aria-label="Country"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {countries.map(([code, label]) => <SelectItem key={code} value={code}>{label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Plan</Label>
              <Select value={plan} onValueChange={setPlan}>
                <SelectTrigger className="h-11 w-full" aria-label="Plan"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Free", "Pro", "Enterprise"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button type="submit" disabled={!canSubmit} className="h-11 w-full text-[15px]">
            {loading ? (
              <><Loader2 className="size-4 animate-spin" /> Evaluating…</>
            ) : (
              <>Evaluate flag <ArrowRight className="size-5" strokeWidth={1.5} /></>
            )}
          </Button>
        </form>

        <section className="space-y-5 bg-muted/30 p-6 sm:p-8" aria-live="polite" aria-busy={loading}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-widest text-muted-foreground">RESPONSE</span>
            <span className="font-mono text-xs text-muted-foreground">
              {outcome ? `HTTP ${outcome.status || "—"} · ${outcome.latency} ms` : "—"}
            </span>
          </div>

          {!loading && !outcome && (
            <div className="rounded-xl border border-dashed bg-background p-8 text-center text-sm text-muted-foreground">
              Enter an API key and click <b className="text-foreground">Evaluate flag</b> to see the response from your server.
            </div>
          )}

          {loading && (
            <div className="space-y-4 py-4">
              <div className="space-y-3 rounded-xl border bg-background p-6">
                <span className="block h-10 w-10 animate-pulse rounded-full bg-muted" />
                <span className="block h-3 w-1/3 animate-pulse rounded bg-muted" />
                <span className="block h-6 w-2/3 animate-pulse rounded bg-muted" />
              </div>
              <p className="text-center text-sm text-muted-foreground">Asking Switchboard…</p>
            </div>
          )}

          {outcome && (
            <>
              <div className="rounded-xl border bg-background p-6 text-center">
                {outcome.variant === "ON" && (
                  <>
                    <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <Check className="size-7" strokeWidth={2} />
                    </span>
                    <span className="mt-4 block text-xs font-semibold tracking-widest text-muted-foreground">THIS USER RECEIVES</span>
                    <h2 className="mt-1 text-2xl font-semibold">The new experience</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{outcome.message}</p>
                  </>
                )}
                {outcome.variant === "OFF" && (
                  <>
                    <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-slate-500 text-white">
                      <Flag className="size-6" strokeWidth={2} />
                    </span>
                    <span className="mt-4 block text-xs font-semibold tracking-widest text-muted-foreground">THIS USER RECEIVES</span>
                    <h2 className="mt-1 text-2xl font-semibold">The current experience</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{outcome.message}</p>
                  </>
                )}
                {outcome.variant === "MAINTENANCE" && (
                  <>
                    <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-amber-500 text-white">
                      <Wrench className="size-6" strokeWidth={2} />
                    </span>
                    <span className="mt-4 block text-xs font-semibold tracking-widest text-muted-foreground">THIS USER SEES THE MAINTENANCE PAGE</span>
                    <h2 className="mt-1 text-2xl font-semibold">We&apos;ll be right back</h2>
                    <p className="mx-auto mt-2 max-w-xs text-sm text-muted-foreground">{outcome.message}</p>
                  </>
                )}
                {outcome.variant !== "ON" && outcome.variant !== "OFF" && outcome.variant !== "MAINTENANCE" && (
                  <>
                    <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-500 text-white">
                      <AlertTriangle className="size-6" strokeWidth={2} />
                    </span>
                    <span className="mt-4 block text-xs font-semibold tracking-widest text-muted-foreground">REQUEST FAILED</span>
                    <h2 className="mt-1 text-2xl font-semibold">{outcome.message}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Treat this like OFF in your app: keep the current experience.</p>
                  </>
                )}
              </div>

              {outcome.nextMaintenance && (
                <div className="rounded-xl border bg-background p-4">
                  <h3 className="text-sm font-semibold">Scheduled maintenance</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Starts {new Date(outcome.nextMaintenance.startsAt).toLocaleString()} · Ends{" "}
                    {new Date(outcome.nextMaintenance.endsAt).toLocaleString()}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{outcome.nextMaintenance.message}</p>
                </div>
              )}

              <div className="overflow-hidden rounded-xl border bg-zinc-950 text-zinc-100 dark:bg-zinc-900">
                <span className="block border-b border-white/10 px-4 py-2 text-xs text-zinc-400">Raw response</span>
                <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed"><code className="font-mono">{rawJson}</code></pre>
              </div>
            </>
          )}
        </section>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border bg-muted/30 p-5 text-sm">
        <KeyRound className="size-[22px] shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <b className="font-medium">Use a dev key for demos.</b>
          <p className="text-muted-foreground">
            The key stays in this page and is only sent to your Switchboard server. Production keys should always stay on your server.
          </p>
        </div>
        <Link href="/docs" className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
          Read authentication guide <ArrowRight className="size-4" strokeWidth={1.5} />
        </Link>
      </div>
    </main>
  );
}
