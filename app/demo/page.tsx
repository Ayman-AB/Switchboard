"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Check, Flag, KeyRound, Loader2 } from "lucide-react";

import { PublicHeader } from "@/components/public-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { defaultRules, evaluate, DEFAULT_MESSAGE, type Draft, type TestUser } from "@/lib/Evaluate";

const FLAG_KEY = "new-checkout";

// The production flag configuration this demo evaluates against.
const demoFlag: Draft = {
  on: true,
  rollout: 10,
  fallback: "maintenance",
  message: DEFAULT_MESSAGE,
  backAt: "",
  rules: defaultRules,
  testers: ["qa@northstar.io", "usr_8421"],
};

type Outcome = { variant: string; reason: string; latency: number; user: TestUser };

function run(user: TestUser): Outcome {
  const r = evaluate(demoFlag, user, FLAG_KEY);
  return { ...r, user, latency: 12 + Math.floor(Math.random() * 18) };
}

export default function ClientDemoPage() {
  const [user, setUser] = useState<TestUser>({ userId: "usr_1098", country: "United States", plan: "Pro" });
  const [loading, setLoading] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const timer = useRef<number | undefined>(undefined);

  // Evaluate once on mount so the panel isn't empty (client-only, avoids hydration mismatch).
  useEffect(() => {
    setOutcome(run(user));
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user.userId.trim()) return;
    setLoading(true);
    setOutcome(null);
    timer.current = window.setTimeout(() => {
      setOutcome(run({ ...user, userId: user.userId.trim() }));
      setLoading(false);
    }, 650);
  }

  const gotNew = outcome?.variant === "New version";
  const json = outcome && {
    flag: FLAG_KEY,
    variant: gotNew ? "on" : "off",
    reason: outcome.reason,
    rollout: demoFlag.rollout,
  };

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-[1100px] px-6 py-14 sm:px-10 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-primary">Interactive client</span>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            See a flag decision<br />as your app sees it.
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Change the user context below and evaluate the production flag in real time.
          </p>
        </div>

        <div className="mt-12 grid overflow-hidden rounded-2xl border bg-background shadow-sm md:grid-cols-2">
          {/* Request */}
          <form onSubmit={submit} className="space-y-5 border-b p-6 sm:p-8 md:border-b-0 md:border-r">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-widest text-muted-foreground">REQUEST</span>
              <StatusBadge tone="warning">PRODUCTION</StatusBadge>
            </div>

            <div className="space-y-2">
              <Label htmlFor="flag-key">Flag key</Label>
              <div className="flex h-11 items-center gap-2 rounded-md border bg-muted/50 px-3 text-muted-foreground">
                <Flag className="size-5" strokeWidth={1.5} aria-hidden="true" />
                <input id="flag-key" value={FLAG_KEY} readOnly className="w-full bg-transparent font-mono text-sm outline-none" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="user-id">User ID</Label>
              <Input id="user-id" className="h-11" value={user.userId} onChange={(e) => setUser({ ...user, userId: e.target.value })} />
            </div>

            <div className="space-y-2">
              <Label>Country</Label>
              <Select value={user.country} onValueChange={(v) => setUser({ ...user, country: v })}>
                <SelectTrigger className="h-11 w-full" aria-label="Country"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["United States", "Canada", "United Kingdom", "Germany"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Plan</Label>
              <Select value={user.plan} onValueChange={(v) => setUser({ ...user, plan: v })}>
                <SelectTrigger className="h-11 w-full" aria-label="Plan"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Free", "Pro", "Enterprise"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <Button type="submit" disabled={loading || !user.userId.trim()} className="h-11 w-full text-[15px]">
              {loading ? (<><Loader2 className="size-4 animate-spin" /> Evaluating…</>) : (<>Evaluate flag <ArrowRight className="size-5" strokeWidth={1.5} /></>)}
            </Button>
          </form>

          {/* Response */}
          <section className="space-y-5 bg-muted/30 p-6 sm:p-8" aria-live="polite" aria-busy={loading}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-widest text-muted-foreground">RESPONSE</span>
              <span className="font-mono text-xs text-muted-foreground">{outcome ? `${outcome.latency} ms` : "—"}</span>
            </div>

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

            {outcome && json && (
              <>
                <div className="rounded-xl border bg-background p-6 text-center">
                  <span className={`mx-auto flex size-12 items-center justify-center rounded-full text-white ${gotNew ? "bg-emerald-500" : "bg-amber-500"}`}>
                    {gotNew ? <Check className="size-7" strokeWidth={2} /> : <AlertTriangle className="size-6" strokeWidth={2} />}
                  </span>
                  <span className="mt-4 block text-xs font-semibold tracking-widest text-muted-foreground">THIS USER RECEIVES</span>
                  <h2 className="mt-1 text-2xl font-semibold">{gotNew ? "New checkout" : outcome.variant}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    <b className="font-medium text-foreground">{outcome.user.userId}</b>: {outcome.reason}.
                  </p>
                </div>
                <div className="overflow-hidden rounded-xl border bg-zinc-950 text-zinc-100 dark:bg-zinc-900">
                  <span className="block border-b border-white/10 px-4 py-2 text-xs text-zinc-400">Raw response</span>
                  <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed"><code className="font-mono">
{"{\n"}
{"  "}<span className="text-sky-300">&quot;flag&quot;</span>: &quot;{json.flag}&quot;,{"\n"}
{"  "}<span className="text-sky-300">&quot;variant&quot;</span>: &quot;{json.variant}&quot;,{"\n"}
{"  "}<span className="text-sky-300">&quot;reason&quot;</span>: &quot;{json.reason}&quot;,{"\n"}
{"  "}<span className="text-sky-300">&quot;rollout&quot;</span>: {json.rollout}{"\n"}
{"}"}
                  </code></pre>
                </div>
              </>
            )}
          </section>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border bg-muted/30 p-5 text-sm">
          <KeyRound className="size-[22px] shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <b className="font-medium">This demo uses a restricted client key.</b>
            <p className="text-muted-foreground">Production API keys should always stay on your server.</p>
          </div>
          <Link href="/docs" className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
            Read authentication guide <ArrowRight className="size-4" strokeWidth={1.5} />
          </Link>
        </div>
      </main>
    </div>
  );
}