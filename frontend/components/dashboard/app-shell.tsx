"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Search } from "lucide-react";

import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { useDashboard } from "@/components/dashboard/dashboard-provider";
import { useUser } from "@/components/user-provider";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { apiFetch } from "@/lib/api";
import { displayName, initialsOf } from "@/lib/user";
import { cn } from "@/lib/utils";

const PROJECT_ID_KEY = "switchboard.projectId";
const PROJECT_NAME_KEY = "switchboard.projectName";

const labels: Record<string, string> = { projects: "Projects", flags: "Flags", playground: "Playground", history: "History", settings: "Settings" };
const humanize = (key: string) => {
  const s = key.replace(/-/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};

function Breadcrumb() {
  const pathname = usePathname();
  const [root, key] = (pathname ?? "").split("/").filter(Boolean);
  const [projectName, setProjectName] = useState<string | null>(null);

  // Nom du projet actif : lu dans le navigateur, sinon demandé au serveur.
  useEffect(() => {
    async function read() {
      const id = localStorage.getItem(PROJECT_ID_KEY);
      if (!id) {
        setProjectName(null);
        return;
      }
      const cached = localStorage.getItem(PROJECT_NAME_KEY);
      if (cached) {
        setProjectName(cached);
        return;
      }
      try {
        const res = await apiFetch("/projects");
        if (res.ok) {
          const list: { id: number; name: string }[] = await res.json();
          const project = list.find((p) => String(p.id) === id);
          if (project) {
            localStorage.setItem(PROJECT_NAME_KEY, project.name);
            setProjectName(project.name);
          }
        }
      } catch {
        // pas grave : on affichera "No project"
      }
    }
    read();
    window.addEventListener("switchboard:project", read);
    return () => window.removeEventListener("switchboard:project", read);
  }, [pathname]);

  const crumbs: { label: string; href?: string }[] = [{ label: projectName ?? "No project", href: "/projects" }];
  if (key) {
    crumbs.push({ label: labels[root] ?? humanize(root), href: `/${root}` }, { label: humanize(key) });
  } else {
    crumbs.push({ label: labels[root] ?? humanize(root ?? "") });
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
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { env, setEnv } = useDashboard();
  const { user } = useUser();

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        router.push("/flags");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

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

          <Breadcrumb />
          <div className="flex-1" />

          <button
            onClick={() => router.push("/flags")}
            className="hidden h-9 w-60 items-center gap-2 rounded-lg border bg-background px-3 text-sm text-muted-foreground transition-colors hover:bg-muted md:flex"
          >
            <Search className="size-4" strokeWidth={1.5} />
            <span className="flex-1 text-left">Search flags…</span>
            <kbd className="rounded border bg-muted px-1.5 py-0.5 font-sans text-[11px]">⌘ K</kbd>
          </button>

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
                {e === "prod" && <span className="size-1.5 rounded-full bg-emerald-500" />}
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