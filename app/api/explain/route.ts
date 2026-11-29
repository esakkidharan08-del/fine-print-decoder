import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_CHARS = 3000;
const WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS = 10;
const hits = new Map<string, number[]>();

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  "Pragma": "no-cache",
  "X-Robots-Tag": "noindex"
};

function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

function allowed(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export async function POST(request: Request) {
  if (process.env.ENABLE_AI_EXPLAIN !== "true" || !process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "disabled" }, { status: 404, headers: NO_STORE });
  }

  const key = clientKey(request);
  if (!allowed(key)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: NO_STORE });
  }

  let body: { clause?: unknown; findingId?: unknown; consent?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400, headers: NO_STORE });
  }

  if (body.consent !== true || typeof body.clause !== "string") {
    return NextResponse.json({ error: "consent_required" }, { status: 400, headers: NO_STORE });
  }

  const clause = body.clause.trim().slice(0, MAX_CHARS);
  if (clause.length < 10) {
    return NextResponse.json({ error: "bad_request" }, { status: 400, headers: NO_STORE });
  }

  const baseUrl = process.env.AI_EXPLAIN_BASE_URL ?? "https://api.openai.com/v1";
  const model = process.env.AI_EXPLAIN_MODEL ?? "gpt-4o-mini";

  try {
    const upstream = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 220,
        messages: [
          {
            role: "system",
            content:
              "You explain one contract clause in plain language for a first-time reader. Use at most three short sentences. Do not give legal advice. Do not invent facts. Mention that a lawyer should check important agreements."
          },
          { role: "user", content: clause }
        ]
      }),
      cache: "no-store"
    });

    if (!upstream.ok) {
      return NextResponse.json({ error: "upstream_failed" }, { status: 502, headers: NO_STORE });
    }

    const payload = (await upstream.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const explanation = payload.choices?.[0]?.message?.content?.trim();
    if (!explanation) {
      return NextResponse.json({ error: "upstream_failed" }, { status: 502, headers: NO_STORE });
    }

    return NextResponse.json({ explanation }, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "upstream_failed" }, { status: 502, headers: NO_STORE });
  }
}
