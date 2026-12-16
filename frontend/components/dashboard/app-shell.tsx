"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { useDashboard } from "@/components/dashboard/dashboard-provider";
import { useUser } from "@/components/user-provider";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { displayName, initialsOf } from "@/lib/user";
import { cn } from "@/lib/utils";

const labels: Record<string, string> = {
  projects: "Projects",
  flags: "Flags",
  playground: "Playground",
  history: "History",
  settings: "Settings",
  status: "Status",
  maintenance: "Maintenance",
  rules: "Targeting rules",
};
const humanize = (key: string) => {
  const s = key.replace(/-/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

function Breadcrumb() {
  const pathname = usePathname();
  const [root, key, section] = (pathname ?? "").split("/").filter(Boolean);
  const crumbs: { label: string; href?: string }[] = [];
  if (root) {
    crumbs.push({ label: labels[root] ?? humanize(root), href: key ? `/${root}` : undefined });
  }
  if (key) {
    crumbs.push({ label: humanize(key), href: section ? `/${root}/${key}` : undefined });
  }
  if (section) {
    crumbs.push({ label: labels[section] ?? humanize(section) });
  }
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
      {crumbs.map((c, i) => (
        <Fragment key={i}>
          {i > 0 && <span aria-hidden="true">/</span>}
          {c.href ? (
            <Link href={c.href} className="hover:text-foreground">
              {c.label}
            </Link>
          ) : (
            <b className="truncate font-medium text-foreground">{c.label}</b>
          )}
        </Fragment>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { env, setEnv } = useDashboard();
  const { user } = useUser();

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <div className="min-h-screen bg-muted/30 lg:grid lg:grid-cols-[256px_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r bg-background lg:block">
        <SidebarNav />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur sm:px-8">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu className="size-5" strokeWidth={1.5} />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SheetDescription className="sr-only">Main navigation</SheetDescription>
              <SidebarNav />
            </SheetContent>
          </Sheet>

          <div className="hidden min-w-0 xl:block">
            <Breadcrumb />
          </div>
          <div className="flex-1" />

          <div role="group" aria-label="Environment" className="flex rounded-lg border bg-muted p-0.5 text-sm">
            {(["dev", "prod"] as const).map((e) => (
              <button
                key={e}
                onClick={() => setEnv(e)}
                aria-pressed={env === e}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1 font-medium text-muted-foreground transition-colors",
                  env === e && "bg-background text-foreground shadow-sm"
                )}
              >
                {env === e && <span className="size-1.5 rounded-full bg-emerald-500" />}
                {e === "dev" ? "Dev" : "Prod"}
              </button>
            ))}
          </div>

          <ThemeToggle />
          <button
            title={displayName(user)}
            className="hidden size-9 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary sm:flex"
          >
            {initialsOf(user)}
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}