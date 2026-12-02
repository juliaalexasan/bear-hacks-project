import { sql } from "@/lib/db";

function clientKey(request: Request, scope: string) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  const ip = forwarded || realIp || "unknown";
  return `${scope}:${ip}`;
}

function tooMany(retryAfterSec: number) {
  return new Response(JSON.stringify({ error: "Too many requests. Try again shortly." }), {
    status: 429,
    headers: {
      "Content-Type": "application/json",
      "Retry-After": String(retryAfterSec),
    },
  });
}

/**
 * Fixed-window limiter persisted in Postgres/PGlite so limits hold across
 * serverless instances for the same database.
 */
export async function rateLimit(
  request: Request,
  scope: string,
  limit: number,
  windowMs: number,
): Promise<Response | null> {
  const key = clientKey(request, scope);
  const resetAt = new Date(Date.now() + windowMs);

  try {
    await sql(
      `INSERT INTO rate_limits (bucket_key, hit_count, reset_at)
       VALUES ($1, 1, $2)
       ON CONFLICT (bucket_key) DO UPDATE SET
         hit_count = CASE
           WHEN rate_limits.reset_at <= NOW() THEN 1
           ELSE rate_limits.hit_count + 1
         END,
         reset_at = CASE
           WHEN rate_limits.reset_at <= NOW() THEN EXCLUDED.reset_at
           ELSE rate_limits.reset_at
         END`,
      [key, resetAt.toISOString()],
    );

    const rows = await sql<{ hit_count: number | string; reset_at: string }>(
      `SELECT hit_count, reset_at FROM rate_limits WHERE bucket_key = $1`,
      [key],
    );
    const row = rows[0];
    if (!row) return null;

    const count = Number(row.hit_count);
    if (count > limit) {
      const retryAfter = Math.max(
        1,
        Math.ceil((new Date(row.reset_at).getTime() - Date.now()) / 1000),
      );
      return tooMany(retryAfter);
    }
    return null;
  } catch (error) {
    // Fail closed on limiter errors in production-like hosts.
    console.error("rateLimit failed", error);
    if (process.env.NODE_ENV === "production" || process.env.DATABASE_URL?.trim()) {
      return tooMany(30);
    }
    return null;
  }
}
