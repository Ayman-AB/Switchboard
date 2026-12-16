"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarClock,
  ChevronDown,
  FlaskConical,
  FolderKanban,
  History,
  Home,
  LayoutDashboard,
  ListFilter,
  LogOut,
  Settings,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useUser } from "@/components/user-provider";
import { displayName, initialsOf } from "@/lib/user";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const workspace = [
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/playground", label: "Playground", icon: FlaskConical },
  { href: "/history", label: "History", icon: History },
];
const manage = [{ href: "/settings", label: "Settings", icon: Settings }];
const flagSections = [
  { view: "overview", label: "Overview", icon: LayoutDashboard },
  { view: "maintenance", label: "Maintenance", icon: CalendarClock },
] as const;

function NavGroup({ items }: { items: typeof workspace }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-0.5">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname?.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
              active && "bg-muted text-foreground"
            )}
          >
            <Icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function FlagSectionNav() {
  const pathname = usePathname() ?? "";
  const [root, key, section] = pathname.split("/").filter(Boolean);
  if (root !== "flags" || !key) return null;

  const base = `/flags/${key}`;
  const activeSection = section === "status" ? "overview" : section ?? "overview";
  const linkClass = (active: boolean) =>
    cn(
      "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
      active && "bg-muted text-foreground before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-primary"
    );

  return (
    <div className="animate-in fade-in slide-in-from-left-2 duration-300 motion-reduce:animate-none mt-4 border-t pt-4">
      <div className="mb-2 flex items-center justify-between px-3">
        <span className="text-xs font-medium text-muted-foreground">Flag</span>
        <span className="max-w-32 truncate font-mono text-[11px] text-muted-foreground/75" title={key}>
          {key}
        </span>
      </div>
      <nav aria-label="Flag sections" className="flex flex-col gap-0.5">
        {flagSections.map(({ view, label, icon: Icon }) => {
          const active = activeSection === view;
          const href = view === "overview" ? base : `${base}/${view}`;
          return (
            <Link key={view} href={href} aria-current={active ? "page" : undefined} className={linkClass(active)}>
              <Icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="mb-1 mt-4 px-3 text-xs font-medium text-muted-foreground">Targeting</div>
      <nav aria-label="Flag targeting" className="flex flex-col gap-0.5">
        <Link
          href={`${base}/rules`}
          aria-current={activeSection === "rules" ? "page" : undefined}
          className={linkClass(activeSection === "rules")}
        >
          <ListFilter className="size-5" strokeWidth={1.5} aria-hidden="true" />
          Targeting rules
        </Link>
      </nav>
    </div>
  );
}

export function SidebarNav() {
  const router = useRouter();
  const { user, logout } = useUser();

  async function handleLogout() {
    try {
      await logout();
      router.replace("/");
    } catch {
      toast.error("Could not log out. Please try again.");
    }
  }

  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <div className="px-2 pb-4 pt-1">
        <Logo />
      </div>
      <span className="px-3 text-xs font-medium text-muted-foreground">Workspace</span>
      <NavGroup items={workspace} />
      <FlagSectionNav />
      <span className="mt-4 px-3 text-xs font-medium text-muted-foreground">Manage</span>
      <NavGroup items={manage} />
      <div className="mt-auto border-t pt-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-muted">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{initialsOf(user)}</span>
              <span className="min-w-0 flex-1 text-sm leading-tight">
                <b className="block truncate font-medium">{displayName(user)}</b>
                <small className="block truncate text-xs text-muted-foreground">{user?.email ?? ""}</small>
              </span>
              <ChevronDown className="size-4 text-muted-foreground" strokeWidth={1.5} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-[220px]">
            <DropdownMenuItem asChild>
              <Link href="/">
                <Home aria-hidden="true" />
                Back to landing page
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => { void handleLogout(); }}>
              <LogOut aria-hidden="true" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}