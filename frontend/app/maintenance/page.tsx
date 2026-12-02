"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Wrench } from "lucide-react";

import { Button } from "@/components/ui/button";

const DEFAULT_MESSAGE = "We're making a few improvements. Please try again shortly.";

function MaintenanceContent() {
  const params = useSearchParams();
  const message = params.get("message") || DEFAULT_MESSAGE;
  const back = params.get("back");
  const backDate = back ? new Date(back) : null;
  const backText = backDate && !isNaN(backDate.getTime()) ? backDate.toLocaleString() : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
      <div className="w-full max-w-md rounded-2xl border bg-background p-10 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
          <Wrench className="size-7" strokeWidth={1.5} />
        </div>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">We&apos;ll be right back</h1>
        <p className="mt-3 text-muted-foreground">{message}</p>
        {backText && (
          <p className="mt-5 rounded-lg bg-muted px-3 py-2 text-sm" suppressHydrationWarning>
            Expected back: <b>{backText}</b>
          </p>
        )}
        <Button variant="outline" className="mt-8" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </div>
    </main>
  );
}

export default function MaintenancePage() {
  return (
    <Suspense fallback={null}>
      <MaintenanceContent />
    </Suspense>
  );
}