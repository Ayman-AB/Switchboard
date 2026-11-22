"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Flag, FolderKanban, History, Home, LogOut, Settings } from "lucide-react";
import { Logo } from "@/components/logo";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useUser } from "@/components/user-provider";
import { cn } from "@/lib/utils";

const workspace = [
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/flags", label: "Flags", icon: Flag },
  { href: "/history", label: "History", icon: History },
];
const manage = [{ href: "/settings", label: "Settings", icon: Settings }];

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

export function SidebarNav() {
  const router = useRouter();
  const { logout } = useUser();
  const [logoutError, setLogoutError] = useState(false);

  async function handleLogout() {
    setLogoutError(false);
    try {
      await logout();
      router.replace("/");
    } catch {
      setLogoutError(true);
    }
  }

  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <div className="px-2 pb-4 pt-1">
        <Logo />
      </div>
      <span className="px-3 text-xs font-medium text-muted-foreground">Workspace</span>
      <NavGroup items={workspace} />
      <span className="mt-4 px-3 text-xs font-medium text-muted-foreground">Manage</span>
      <NavGroup items={manage} />
      <div className="mt-auto border-t pt-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-muted">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                AM
              </span>
              <span className="min-w-0 flex-1 text-sm leading-tight">
                <b className="block truncate font-medium">Alex Morgan</b>
                <small className="block truncate text-xs text-muted-foreground">alex@northstar.io</small>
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
        {logoutError && <p role="alert" className="mt-2 px-2 text-xs text-destructive">Could not log out. Please try again.</p>}
      </div>
    </div>
  );
}