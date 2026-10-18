"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";

export function CodeBlock({ children, language = "JavaScript" }: { children: string; language?: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(children);
      toast.success("Code copied to clipboard");
    } catch {
      toast.error("Couldn't copy. Select the code and copy it manually.");
    }
  }

  return (
    <div className="my-5 overflow-hidden rounded-xl border bg-zinc-950 text-zinc-100 dark:bg-zinc-900">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs text-zinc-400">
        <span>{language}</span>
        <button
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-white/10 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Copy className="size-4" strokeWidth={1.5} /> Copy
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed">
        <code className="font-mono">{children}</code>
      </pre>
    </div>
  );
}