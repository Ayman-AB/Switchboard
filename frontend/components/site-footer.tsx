import Link from "next/link";
import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer>
      <div className="footer-brand">
        <Logo />
        <p>
          Control what ships.
          <br />
          Protect every release.
        </p>
      </div>
      <div className="footer-links">
        <div>
          <b>Product</b>
          <Link href="/projects">Dashboard</Link>
          <Link href="/history">History</Link>
          <Link href="/demo">Client demo</Link>
        </div>
        <div>
          <b>Resources</b>
          <Link href="/docs">Documentation</Link>
          <Link href="/maintenance">Maintenance page</Link>
        </div>
        <div>
          <b>Account</b>
          <Link href="/login">Log in</Link>
          <Link href="/register">Create an account</Link>
        </div>
      </div>
      <span className="copyright">© {new Date().getFullYear()} Switchboard</span>
    </footer>
  );
}