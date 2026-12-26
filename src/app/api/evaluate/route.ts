import { NextResponse } from "next/server";

export const maxDuration = 60;

const ALLOWED_FLAGS = new Set([
  "shop-home",
  "shop-checkout",
  "promo-banner",
  "order-rules",
]);

type EvaluateBody = {
  flag?: unknown;
  user?: unknown;
};

export async function POST(request: Request) {
  let body: EvaluateBody;
  try {
    body = (await request.json()) as EvaluateBody;
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  if (typeof body.flag !== "string" || !ALLOWED_FLAGS.has(body.flag)) {
    return NextResponse.json({ error: "Flag inconnu." }, { status: 400 });
  }

  const user: Record<string, string> = {};
  if (body.user !== undefined && body.user !== null) {
    if (typeof body.user !== "object" || Array.isArray(body.user)) {
      return NextResponse.json({ error: "Attributs utilisateur invalides." }, { status: 400 });
    }
    for (const [key, value] of Object.entries(body.user)) {
      if (typeof value !== "string") {
        return NextResponse.json({ error: "Les attributs doivent être du texte." }, { status: 400 });
      }
      user[key] = value;
    }
  }

  const baseUrl = process.env.SWITCHBOARD_API_URL?.trim().replace(/\/+$/, "");
  const apiKey = process.env.SWITCHBOARD_API_KEY?.trim();
  if (!baseUrl || !apiKey) {
    return NextResponse.json(
      { error: "Configurez SWITCHBOARD_API_URL et SWITCHBOARD_API_KEY côté serveur." },
      { status: 503 },
    );
  }

  const timeoutMs = Number(process.env.SWITCHBOARD_TIMEOUT_MS) || 60000;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const upstream = await fetch(`${baseUrl}/evaluate`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ flag: body.flag, user }),
      cache: "no-store",
      signal: controller.signal,
    });

    const responseText = await upstream.text();
    let data: unknown = null;
    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch {
        return NextResponse.json(
          { error: `Réponse Switchboard invalide (HTTP ${upstream.status}).` },
          { status: 502 },
        );
      }
    }

    if (!data || typeof data !== "object" || Array.isArray(data)) {
      if (upstream.status === 401) {
        return NextResponse.json(
          { error: "Clé API Switchboard invalide ou absente." },
          { status: 401 },
        );
      }
      return NextResponse.json(
        { error: `Réponse Switchboard invalide (HTTP ${upstream.status}).` },
        { status: upstream.ok ? 502 : upstream.status },
      );
    }

    return NextResponse.json(data, { status: upstream.status });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    return NextResponse.json(
      { error: timedOut ? "Switchboard met trop de temps à répondre." : "Switchboard est injoignable." },
      { status: timedOut ? 504 : 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
