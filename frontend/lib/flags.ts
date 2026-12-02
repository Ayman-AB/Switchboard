export type FlagStatus = "ON" | "OFF" | "MAINTENANCE";
export type Environment = "dev" | "prod";

export type Flag = {
  id?: number;
  name: string;
  key: string;
  status: FlagStatus;
  rollout: number;
  changed: string;
  description?: string | null;
  maintenanceMessage?: string | null;
  maintenanceReturnAt?: string | null;
  updatedAt?: string | null;
};

/** Objet renvoyé par l'API (FlagDTO côté Java). */
export type FlagDTO = {
  id: number;
  key: string;
  name: string;
  description?: string | null;
  env?: string;
  status: FlagStatus;
  enabled: boolean;
  rollout: number;
  maintenanceMessage?: string | null;
  maintenanceReturnAt?: string | null;
  updatedAt?: string | null;
};

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Le serveur envoie "2026-11-30T22:24:51.682834" (6 décimales) : on garde 3 pour que JS le lise. */
export function parseServerDate(iso?: string | null): Date | null {
  if (!iso) return null;
  const d = new Date(iso.replace(/(\.\d{3})\d+/, "$1"));
  return isNaN(d.getTime()) ? null : d;
}

export function timeAgo(iso?: string | null): string {
  const d = parseServerDate(iso);
  if (!d) return "—";
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

export function toFlag(dto: FlagDTO): Flag {
  return {
    id: dto.id,
    name: dto.name,
    key: dto.key,
    status: dto.status,
    rollout: dto.rollout,
    changed: timeAgo(dto.updatedAt),
    description: dto.description,
    maintenanceMessage: dto.maintenanceMessage,
    maintenanceReturnAt: dto.maintenanceReturnAt,
    updatedAt: dto.updatedAt,
  };
}