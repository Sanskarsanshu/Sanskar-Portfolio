import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const ABACUS_NAMESPACE = "sanskar-portfolio-live";
const ABACUS_KEY = "visits";
const REDIS_KEY = "portfolio:views";

const LOCAL_FILE = process.env.VERCEL
  ? path.join("/tmp", "portfolio-data", "views.json")
  : path.join(process.cwd(), "data", "views.json");

function readLocalCount(): number {
  try {
    if (fs.existsSync(LOCAL_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_FILE, "utf-8"));
      if (typeof parsed?.views === "number" && Number.isFinite(parsed.views)) {
        return Math.max(0, Math.floor(parsed.views));
      }
    }
  } catch {
    // ignore local read errors
  }
  return 0;
}

function writeLocalCount(views: number): void {
  try {
    const dir = path.dirname(LOCAL_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(
      LOCAL_FILE,
      JSON.stringify({ views, updatedAt: new Date().toISOString() }, null, 2),
      "utf-8"
    );
  } catch {
    // ignore read-only FS errors
  }
}

async function queryRedis(action: "get" | "incr"): Promise<number | null> {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;

  try {
    const endpoint = `${url.replace(/\/$/, "")}/${action}/${encodeURIComponent(REDIS_KEY)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: number | string | null };
    const n = Number(data?.result ?? 0);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  } catch {
    return null;
  }
}

async function queryAbacus(action: "get" | "hit"): Promise<number | null> {
  try {
    const res = await fetch(
      `https://abacus.jasoncameron.dev/${action}/${ABACUS_NAMESPACE}/${ABACUS_KEY}`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { value?: number };
    if (typeof data?.value === "number" && Number.isFinite(data.value)) {
      return Math.max(0, Math.floor(data.value));
    }
    return null;
  } catch {
    return null;
  }
}

async function handleViews(increment: boolean) {
  // 1. Upstash Redis / Vercel KV (if configured)
  const redisVal = await queryRedis(increment ? "incr" : "get");
  if (redisVal !== null) {
    writeLocalCount(redisVal);
    return { views: redisVal, source: "redis" as const };
  }

  // 2. Abacus zero-config global atomic counter (persists across Vercel cold starts)
  const abacusVal = await queryAbacus(increment ? "hit" : "get");
  if (abacusVal !== null) {
    writeLocalCount(abacusVal);
    return { views: abacusVal, source: "abacus" as const };
  }

  // 3. Offline / local JSON fallback
  const current = readLocalCount();
  const next = increment ? current + 1 : current;
  if (increment) writeLocalCount(next);
  return { views: next, source: "local" as const };
}

export async function GET() {
  const result = await handleViews(false);
  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

export async function POST() {
  const result = await handleViews(true);
  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
