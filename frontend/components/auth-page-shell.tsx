import type { ReactNode } from "react";
import Link from "next/link";

import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Card } from "@/components/ui/card";

export function AuthPageShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-muted/40 px-4 py-16">
      <div className="absolute left-6 top-6 sm:left-10 sm:top-8">
        <Logo />
      </div>
      <div className="absolute right-6 top-6 sm:right-10 sm:top-8">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-[420px] gap-0 rounded-2xl p-8 shadow-sm sm:p-10">
        {children}
      </Card>

      <Link href="/" className="mt-8 text-sm text-muted-foreground transition-colors hover:text-foreground">
        ← Back to website
      </Link>
    </div>
  );
}
