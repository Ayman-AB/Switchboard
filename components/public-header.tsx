import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export function PublicHeader() {
  return (
    <header className="public-header">
      <Logo />
      <nav>
        <Link href="/">Product</Link>
        <Link href="/docs">Documentation</Link>
        <Link href="/demo">Client demo</Link>
      </nav>
      <div className="header-actions">
        <ThemeToggle />
        <Button variant="ghost" className="text-button h-auto px-3 font-semibold text-foreground" asChild>
          <Link href="/login">Log in</Link>
        </Button>
        <Button size="header" asChild>
          <Link href="/projects">Open dashboard</Link>
        </Button>
      </div>
    </header>
  );
}
