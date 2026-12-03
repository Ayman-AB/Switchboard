import type { User } from "@/components/user-provider";

/** Nom à afficher : nom complet, sinon e-mail. */
export function displayName(user: User | null): string {
  return user?.fullName || user?.fullname || user?.email || "";
}

/** Initiales pour l'avatar : "Test User" -> "TU", "test@test.com" -> "TT". */
export function initialsOf(user: User | null): string {
  const letters = displayName(user)
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
  return letters || "?";
}