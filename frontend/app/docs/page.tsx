"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, FileText, Wrench } from "lucide-react";

import { PublicHeader } from "@/components/public-header";
import { CodeBlock } from "@/components/code-block";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const sections = [
  { id: "quick", label: "Quick start" },
  { id: "projects", label: "Projects and dashboard" },
  { id: "demo", label: "Demo and Playground" },
  { id: "auth", label: "Authentication" },
  { id: "evaluate", label: "Evaluate a flag" },
  { id: "responses", label: "Responses" },
  { id: "environments", label: "Environments and keys" },
  { id: "maintenance", label: "Maintenance mode" },
  { id: "history", label: "Change history" },
  { id: "rules", label: "Targeting rules" },
  { id: "limits", label: "Current limitations" },
  { id: "best", label: "Best practices" },
];

const quickCode = `1. Log in and create a project      (Projects → Create project)
2. Open that project                (Projects → ⋯ → Open project)
3. Create a flag                    (Flags → Create flag)
4. Create an API key                (Projects → ⋯ → Manage API keys)
   or choose a project in Settings  (Settings → Project to manage)
5. Choose Dev or Prod and add key   (Settings → Environments → Add API key)
6. Call POST /evaluate from your app`;

const authCode = `const API = "http://localhost:8080/switchboard/api";
const KEY = "sb_prod_YOUR_KEY"; // keep it on your server

fetch(API + "/evaluate", {
  method: "POST",
  headers: {
    "Authorization": "Bearer " + KEY,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ flag: "new-checkout" })
});`;

const evaluateCode = `// POST /evaluate
{
  "flag": "new-checkout",
  "user": {
    "country": "US",
    "plan": "pro"
  }
}`;

const curlCode = [
  "curl -X POST http://localhost:8080/switchboard/api/evaluate \\",
  '  -H "Authorization: Bearer sb_prod_YOUR_KEY" \\',
  '  -H "Content-Type: application/json" \\',
  `  -d '{"flag":"new-checkout","user":{"country":"US"}}'`,
].join("\n");

const responsesCode = `// The flag is ON
{ "variant": "ON", "message": "Flag is enabled", "serverTime": "2026-12-13T21:00:00Z" }

// The flag is OFF
{ "variant": "OFF", "message": "Flag is disabled", "serverTime": "2026-12-13T21:00:00Z" }

// The flag is in MAINTENANCE
{
  "variant": "MAINTENANCE",
  "message": "Payment is being updated. Please come back soon.",
  "nextMaintenance": {
    "startsAt": "2026-12-14T01:00:00Z",
    "endsAt": "2026-12-14T01:30:00Z",
    "message": "Payment is being updated. Please come back soon."
  },
  "serverTime": "2026-12-13T21:00:00Z"
}`;

const useCode = `const res = await fetch(API + "/evaluate", { /* ... */ });
const { variant, message, nextMaintenance, serverTime } = await res.json();

if (variant === "MAINTENANCE") {
  showMaintenancePage(message);   // your custom message
} else if (variant === "ON") {
  showNewCheckout();
} else {
  showCurrentCheckout();          // OFF = safe fallback
}`;

const errorsCode = `{ "variant": null, "message": "Invalid API key" }
{ "variant": null, "message": "Flag not found" }
{ "variant": null, "message": "Invalid request" }`;

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -65% 0px" }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);
  return [active, setActive] as const;
}

const ids = sections.map((s) => s.id);

const h2 = "mt-12 scroll-mt-24 text-2xl font-semibold tracking-tight";
const p = "mt-3 leading-7 text-muted-foreground";
const code = "rounded bg-muted px-1.5 py-0.5 font-mono text-[13px] text-foreground";

export default function DocsPage() {
  const [active, setActive] = useActiveSection(ids);

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <div className="mx-auto grid max-w-[1180px] gap-10 px-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* Left sidebar */}
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] flex-col gap-1 overflow-y-auto py-10 lg:flex">
          <strong className="mb-3 text-sm font-semibold">Documentation</strong>
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              onClick={() => setActive(s.id)}
              className={cn(
                "rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                active === s.id && "bg-muted font-medium text-foreground"
              )}
            >
              {s.label}
            </a>
          ))}
          <div className="mt-auto rounded-xl border bg-muted/40 p-4 text-sm">
            <b className="block font-semibold">Ready to start?</b>
            <span className="mt-1 block text-muted-foreground">Create a project and your first flag.</span>
            <Button asChild variant="outline" size="sm" className="mt-3 w-full">
              <Link href="/projects">Open dashboard</Link>
            </Button>
          </div>
        </aside>

        {/* Content */}
        <main className="max-w-[720px] py-10 pb-24 lg:py-14">
          <div className="text-xs font-semibold tracking-widest text-primary">GETTING STARTED</div>
          <h1 id="quick" className="mt-3 scroll-mt-24 text-4xl font-semibold tracking-tight">
            Quick start
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Switchboard lets you turn features on or off, or put them in maintenance, without redeploying your app.
          </p>
          <CodeBlock>{quickCode}</CodeBlock>

          <div className="mt-8 flex gap-3 rounded-xl border bg-muted/40 p-4">
            <FileText className="mt-0.5 size-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <div className="text-sm">
              <b className="font-semibold">Before you begin</b>
              <p className="mt-1 text-muted-foreground">
                Create a project, then open it from the Projects menu. Every project has two environments:
                <code className={code}> dev</code> and <code className={code}> prod</code>.
              </p>
            </div>
          </div>

          <h2 id="projects" className={h2}>
            Projects and the dashboard
          </h2>
          <p className={p}>
            Projects keep flags and API keys separate for each application. From <b>Projects</b>, use the three-dot
            menu to open a project&apos;s flags, manage its API keys, edit it, or delete it. You can also enter{" "}
            <b>Settings</b> directly and use <b>Project to manage</b> to select or switch projects. Selecting a project
            in Settings also makes it the current project for the rest of the dashboard.
          </p>
          <p className={p}>
            Choose <b>Dev</b> or <b>Prod</b> from the dashboard header to view and change flags for that environment.
            Flags have independent states in each environment. The flag list supports searching and filtering by
            status. Open a flag to manage its overview and status together, with Maintenance and Targeting rules in
            separate sidebar sections.
          </p>

          <h2 id="demo" className={h2}>
            Static demo and live Playground
          </h2>
          <p className={p}>
            The public <Link href="/demo" className="text-primary underline underline-offset-4">Client demo</Link> is
            an interactive, static example: you can edit the sample request and click to see a short processing
            animation and example response. It does <b>not</b> send a request, require an API key, or evaluate the
            edited JSON.
          </p>
          <p className={p}>
            The dashboard <Link href="/playground" className="text-primary underline underline-offset-4">Playground</Link>{" "}
            is different: it sends a real <code className={code}>POST /evaluate</code> request to the configured API.
            Supply a valid API key for the project/environment and an existing flag key to test it.
          </p>

          <h2 id="auth" className={h2}>
            Authentication
          </h2>
          <p className={p}>
            Send your API key in the <code className={code}>Authorization</code> header as a{" "}
            <code className={code}>Bearer</code> token. Keep production keys on your server and never expose them in
            client-side code.
          </p>
          <CodeBlock>{authCode}</CodeBlock>

          <h2 id="evaluate" className={h2}>
            Evaluate a flag
          </h2>
          <p className={p}>
            Send <code className={code}>POST /evaluate</code> with the flag key. The optional{" "}
            <code className={code}>user</code> object is a set of text attributes (country, plan…) used by targeting
            rules.
          </p>
          <CodeBlock>{evaluateCode}</CodeBlock>
          <p className={p}>The same call with curl:</p>
          <CodeBlock>{curlCode}</CodeBlock>

          <h2 id="responses" className={h2}>
            Responses
          </h2>
          <p className={p}>
            The answer includes a <code className={code}>variant</code>, a human-readable <code className={code}>message</code>,
            and the server&apos;s current UTC time in <code className={code}>serverTime</code>. If a future maintenance window
            is pending, <code className={code}>nextMaintenance</code> includes its UTC start/end times and message.
            The variant is <code className={code}>ON</code>, <code className={code}>OFF</code> or{" "}
            <code className={code}>MAINTENANCE</code>.
          </p>
          <CodeBlock>{responsesCode}</CodeBlock>
          <CodeBlock>{useCode}</CodeBlock>
          <p className={p}>
            When something is wrong, the variant is <code className={code}>null</code> and the HTTP status is not 2xx.
            Treat it like <code className={code}>OFF</code> so your app always has a safe fallback:
          </p>
          <CodeBlock>{errorsCode}</CodeBlock>

          <h2 id="environments" className={h2}>
            Environments and keys
          </h2>
          <p className={p}>
            Each key belongs to one project and one environment. Keys look like{" "}
            <code className={code}>sb_dev_…</code> or <code className={code}>sb_prod_…</code>, and a key only evaluates
            flags in its own project and environment. You can create multiple named keys. The full secret is shown
            when it is created; later, the dashboard shows only its prefix.
          </p>
          <p className={p}>
            Select the project in <b>Settings → Project to manage</b>, choose Dev or Prod in the dashboard header,
            then create a key in <b>Settings → Environments</b>. Disable or delete a compromised key and create a
            replacement.
          </p>

          <h2 id="maintenance" className={h2}>
            Maintenance mode
          </h2>
          <div className="mt-4 flex gap-3 rounded-xl border p-4">
            <Wrench className="mt-0.5 size-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              Open a flag and use <b className="text-foreground">Scheduled maintenance</b> to set a start, end and
              client-facing message for the selected environment. Times are entered in your local timezone and stored
              as UTC. The backend checks due schedules every 30 seconds; at the start it disables the flag and
              <code className={code}> /evaluate</code> returns <code className={code}>MAINTENANCE</code> with your message.
            </p>
          </div>
          <p className={p}>
            At the end, the previous flag state is restored unless a manager changed the flag manually during the
            window. A late or missed window is recorded without turning maintenance on after its end. Overlapping
            pending/active windows for the same environment are rejected. The API does not push notifications to client
            apps: the backend scheduler must be running for transitions to occur. Clients should call{" "}
            <code className={code}>/evaluate</code> as part of their normal request flow and
            display the returned message. <code className={code}>nextMaintenance</code> lets clients show a planned
            downtime notice before it starts. Evaluation remains read-only. Manual Maintenance mode is immediate; its
            optional “Back at” time is informational only. The dashboard also provides a ready-made maintenance page at{" "}
            <Link href="/maintenance" className="text-primary underline underline-offset-4">
              /maintenance
            </Link>
            , which accepts <code className={code}>?message=</code> and <code className={code}>&amp;back=</code>.
          </p>

          <h2 id="history" className={h2}>
            Change history
          </h2>
          <p className={p}>
            The dashboard <b>History</b> page shows recorded flag and targeting-rule changes for the selected
            environment across the projects you own. Search by text or filter by flag and actor. Entries include
            the action, before/after details, project, actor, and timestamp.
          </p>

          <h2 id="rules" className={h2}>
            Targeting rules
          </h2>
          <p className={p}>
            When a flag is ON and has no rules, everyone gets <code className={code}>ON</code>. When it has rules, the
            API checks them in order and the first rule whose attribute <i>is</i> the given value (case-insensitive)
            decides the result. If no rule matches, the answer is <code className={code}>OFF</code>. Add rules from a
            flag&apos;s three-dot menu or its Rules table; rules belong to the currently selected environment. Edit a
            saved rule from its row actions, or use the arrows to change its priority.
          </p>

          <h2 id="limits" className={h2}>
            Current limitations
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-muted-foreground">
            <li>Rules currently support case-insensitive exact text matches with an ON or OFF result. Other match operators are not available yet.</li>
            <li>The Settings sections named General and Team access are placeholders; team/member management is not available.</li>
            <li>API keys can be created, disabled, and deleted. There is no dedicated key-rotation operation; create a replacement key, update your application, then disable or delete the old key.</li>
            <li>Scheduled maintenance transitions are processed by the running backend; if it is offline, a transition can be delayed or the window can be recorded as missed.</li>
            <li>The public Client demo always shows its fixed example response. Use the dashboard Playground to test real evaluations.</li>
            <li>API key descriptions are not persisted; the saved key name is what appears in the key list.</li>
          </ul>

          <h2 id="best" className={h2}>
            Best practices
          </h2>
          <div className="mt-4 space-y-3">
            {[
              "Treat anything other than ON as the safe, current behavior of your app.",
              "Use a dev key while building and switch to the prod key only in production.",
              "Keep keys on your server and revoke any key that has been exposed.",
              "Check the History page to see who changed a flag and when.",
            ].map((tip) => (
              <div key={tip} className="flex gap-3 rounded-xl border p-4">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <Check className="size-3.5" strokeWidth={2} aria-hidden="true" />
                </span>
                <p className="text-sm text-muted-foreground">{tip}</p>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}