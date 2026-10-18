import { Flag } from "lucide-react";
import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="Switchboard home">
      <span className="logo-mark">
        <Flag className="icon" size={19} strokeWidth={1.5} aria-hidden="true" />
      </span>
      <span>Switchboard</span>
    </Link>
  );
}
