"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";

import { PublicHeader } from "@/components/public-header";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const response = { variant: "ON", message: "Flag is enabled" };

export default function ClientDemoPage() {
  const [phase, setPhase] = useState<"ready" | "processing" | "complete">("ready");
  const [requestBody, setRequestBody] = useState(() =>
    JSON.stringify({
      flag: "new-checkout",
      user: { userId: "usr_1098", country: "US", plan: "Pro" },
    }, null, 2)
  );

  useEffect(() => {
    if (phase !== "processing") return;
    const timer = window.setTimeout(() => setPhase("complete"), 900);
    return () => window.clearTimeout(timer);
  }, [phase]);

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-[1100px] px-6 py-14 sm:px-10 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-primary">Client demo</span>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            See a flag decision<br />as your app sees it.
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            A static example of the request your app sends and the response it receives.
          </p>
        </div>

        <div className="mt-12 grid overflow-hidden rounded-2xl border bg-background shadow-sm md:grid-cols-2">
          <section className="space-y-5 border-b p-6 sm:p-8 md:border-b-0 md:border-r">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-widest text-muted-foreground">REQUEST</span>
              <StatusBadge tone="neutral">EXAMPLE</StatusBadge>
            </div>

            <div className="rounded-md border bg-muted/30 px-3 py-3">
              <span className="mr-3 rounded bg-emerald-500/10 px-2 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                POST
              </span>
              <code className="font-mono text-sm">/evaluate</code>
            </div>

            <div className="space-y-2">
              <label htmlFor="example-request-body" className="text-sm font-medium">Request body (editable)</label>
              <Textarea
                id="example-request-body"
                value={requestBody}
                onChange={(event) => {
                  setRequestBody(event.target.value);
                  setPhase("ready");
                }}
                spellCheck={false}
                className="min-h-48 resize-y font-mono text-sm leading-relaxed"
                aria-describedby="example-request-hint"
              />
              <p id="example-request-hint" className="text-xs text-muted-foreground">
                Change the flag or add any sample user attributes you want.
              </p>
            </div>

            <Button
              type="button"
              onClick={() => setPhase("processing")}
              disabled={phase === "processing"}
              className="h-11 w-full text-[15px]"
            >
              {phase === "processing" ? (
                <><Loader2 className="size-4 animate-spin" /> Processing example…</>
              ) : phase === "complete" ? (
                <>Run example again <ArrowRight className="size-5" strokeWidth={1.5} /></>
              ) : (
                <>Show example response <ArrowRight className="size-5" strokeWidth={1.5} /></>
              )}
            </Button>

          </section>

          <section
            className="space-y-5 bg-muted/30 p-6 sm:p-8"
            aria-label="Example response"
            aria-live="polite"
            aria-busy={phase === "processing"}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-widest text-muted-foreground">RESPONSE</span>
              <span className="font-mono text-xs text-muted-foreground">
                {phase === "complete" ? "HTTP 200 · example" : phase === "processing" ? "Processing…" : "—"}
              </span>
            </div>

            {phase === "ready" && (
              <div className="rounded-xl border border-dashed bg-background p-8 text-center text-sm text-muted-foreground">
                Click <b className="text-foreground">Show example response</b> to see a sample result.
              </div>
            )}

            {phase === "processing" && (
              <div className="space-y-4 rounded-xl border bg-background p-6" role="status">
                <span className="block h-10 w-10 animate-pulse rounded-full bg-muted" />
                <span className="block h-3 w-1/3 animate-pulse rounded bg-muted" />
                <span className="block h-6 w-2/3 animate-pulse rounded bg-muted" />
                <p className="mb-0 text-center text-sm text-muted-foreground">Preparing the static example…</p>
              </div>
            )}

            {phase === "complete" && (
              <>
                <div className="rounded-xl border bg-background p-6 text-center">
                  <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-500 text-white">
                    <Check className="size-7" strokeWidth={2} />
                  </span>
                  <span className="mt-4 block text-xs font-semibold tracking-widest text-muted-foreground">THIS USER RECEIVES</span>
                  <h2 className="mt-1 text-2xl font-semibold">The new experience</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{response.message}</p>
                </div>

                <div className="overflow-hidden rounded-xl border bg-zinc-950 text-zinc-100 dark:bg-zinc-900">
                  <span className="block border-b border-white/10 px-4 py-2 text-xs text-zinc-400">Example response</span>
                  <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed">
                    <code className="font-mono">{JSON.stringify(response, null, 2)}</code>
                  </pre>
                </div>
              </>
            )}

            <p className="mb-0 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground">
              Static example only. No API key is requested and this page does not send an evaluation request.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
