export const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/switchboard/api";

/** fetch avec le cookie de session. Redirige vers /login si 401. */
export async function apiFetch(path: string, init: RequestInit = {}) {
  const res = await fetch(`${API}${path}`, { credentials: "include", ...init });
  if (res.status === 401 && typeof window !== "undefined") {
    window.location.href = "/login";
  }
  return res;
}

export const form = (data: Record<string, string>) => new URLSearchParams(data);
