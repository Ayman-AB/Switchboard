"use client";

import { useEffect, useState } from "react";
import { Check, FileText } from "lucide-react";

import { PublicHeader } from "@/components/public-header";
import { CodeBlock } from "@/components/code-block";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const sections = [
  { id: "quick", label: "Quick start" },
  { id: "auth", label: "Authentication" }, 
  { id: "evaluate", label: "Evaluate a flag" },
  { id: "rollout", label: "Rollout and rules" },
  { id: "best", label: "Best practices" },
];

const authCode = `const response = await fetch(
  "https://api.switchboard.dev/v1/evaluate",
  {
    headers: {
      Authorization: "Bearer sb_prod_••••••••"
    }
  }
);`;

const evaluateCode = `// POST /v1/evaluate
{
  "flag": "new-checkout",
  "context": {
    "userId": "usr_123",
    "country": "US",
    "plan": "pro"
  }
}

// Response
{ "variant": "on", "reason": "rollout" }`;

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

export default function DocsPage() {
  const [active, setActive] = useActiveSection(ids);

  const navLink = (s: (typeof sections)[number], style: string, activeStyle: string) => (
    <a
      key={s.id}
      href={`#${s.id}`}
      onClick={() => setActive(s.id)}
      className={cn(style, active === s.id && activeStyle)}
    >
      {s.label}
    </a>
  );

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <div className="mx-auto grid max-w-[1280px] gap-10 px-6 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_200px]">
        {/* Left sidebar */}
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] flex-col gap-1 overflow-y-auto py-10 lg:flex">
          <strong className="mb-3 text-sm font-semibold">Documentation</strong>
          {sections.map((s) =>
            navLink(
              s,
              "rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              "bg-muted font-medium text-foreground"
            )
          )}
          <div className="mt-auto rounded-xl border bg-muted/40 p-4 text-sm">
            <b className="block font-semibold">Need help?</b>
            <span className="mt-1 block text-muted-foreground">Get in touch with our team.</span>
            <Button variant="outline" size="sm" className="mt-3 w-full">
              Contact support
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
            Connect your app and evaluate your first feature flag in under five minutes.
          </p>

          <div className="mt-8 flex gap-3 rounded-xl border bg-muted/40 p-4">
            <FileText className="mt-0.5 size-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <div className="text-sm">
              <b className="font-semibold">Before you begin</b>
              <p className="mt-1 text-muted-foreground">
                Create a project and copy the API key for the environment you want to use.
              </p>
            </div>
          </div>

          <h2 id="auth" className="mt-12 scroll-mt-24 text-2xl font-semibold tracking-tight">
            Authentication
          </h2>
          <p className="mt-3 leading-7 text-muted-foreground">
            Send your environment API key in the{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[13px] text-foreground">Authorization</code>{" "}
            header. Keep production keys on your server and never expose them in client-side code.
          </p>
          <CodeBlock>{authCode}</CodeBlock>

          <h2 id="evaluate" className="mt-12 scroll-mt-24 text-2xl font-semibold tracking-tight">
            Evaluate a flag
          </h2>
          <p className="mt-3 leading-7 text-muted-foreground">
            Provide a flag key and context about the current user. The response always includes the selected variant and
            the reason it was chosen.
          </p>
          <CodeBlock>{evaluateCode}</CodeBlock>

          <h2 id="rollout" className="mt-12 scroll-mt-24 text-2xl font-semibold tracking-tight">
            Rollout and rules
          </h2>
          <p className="mt-3 leading-7 text-muted-foreground">
            Rollouts assign users consistently based on their user ID. Rules are evaluated from top to bottom, and the
            first matching rule wins.
          </p>

          <h2 id="best" className="mt-12 scroll-mt-24 text-2xl font-semibold tracking-tight">
            Best practices
          </h2>
          <div className="mt-4 flex gap-3 rounded-xl border p-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Check className="size-[18px]" strokeWidth={2} aria-hidden="true" />
            </span>
            <div className="text-sm">
              <b className="font-semibold">Always have a fallback</b>
              <p className="mt-1 text-muted-foreground">
                Your app should show a safe default if the service is unavailable or a response is delayed.
              </p>
            </div>
          </div>
        </main>

        {/* Right: on this page */}
        <aside className="sticky top-16 hidden h-fit flex-col gap-1 py-14 text-sm xl:flex">
          <span className="mb-2 text-xs font-semibold tracking-widest text-muted-foreground">ON THIS PAGE</span>
          {sections.map((s) =>
            navLink(
              s,
              "border-l-2 border-transparent py-1.5 pl-3 text-muted-foreground transition-colors hover:text-foreground",
              "border-primary font-medium text-foreground"
            )
          )}
        </aside>
      </div>
    </div>
  );
}