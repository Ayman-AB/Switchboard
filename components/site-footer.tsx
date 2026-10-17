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
          <Link href="/demo">Client demo</Link>
        </div>
        <div>
          <b>Resources</b>
          <Link href="/docs">Documentation</Link>
          <button type="button">Status</button>
        </div>
        <div>
          <b>Company</b>
          <button type="button">Security</button>
          <button type="button">Contact</button>
        </div>
      </div>
      <span className="copyright">© 2025 Switchboard, Inc.</span>
    </footer>
  );
}
