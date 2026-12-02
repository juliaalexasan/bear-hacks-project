import { sql } from "@/lib/db";
import { logServerError } from "@/lib/secrets";

/**
 * Prefer platform / edge IPs. Client-supplied leftmost X-Forwarded-For values
 * are ignored when a proxy has appended the real hop on the right.
 */
export function clientIp(request: Request): string {
  const platformIp =
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("true-client-ip")?.trim() ||
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (platformIp) return platformIp.toLowerCase();

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1].toLowerCase();
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.toLowerCase();
  return "unknown";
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

/** Drop a bounded batch of expired buckets so unique keys cannot grow without bound. */
async function pruneExpiredRateLimits(limit = 200): Promise<void> {
  await sql(
    `DELETE FROM rate_limits
     WHERE bucket_key IN (
       SELECT bucket_key FROM rate_limits
       WHERE reset_at <= NOW()
       ORDER BY reset_at
       LIMIT $1
     )`,
    [limit],
  );
}

async function hitBucket(key: string, limit: number, windowMs: number): Promise<Response | null> {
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

    // ~5% of hits clean a small expired batch (keeps table size bounded without
    // paying a full-table delete on every request).
    if (Math.random() < 0.05) {
      await pruneExpiredRateLimits().catch((error) => {
        logServerError("rateLimit prune failed", error);
      });
    }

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
    logServerError("rateLimit failed", error);
    if (process.env.NODE_ENV === "production" || process.env.DATABASE_URL?.trim()) {
      return tooMany(30);
    }
    return null;
  }
}

/** Fixed-window limiter keyed by a derived client IP. */
export async function rateLimit(
  request: Request,
  scope: string,
  limit: number,
  windowMs: number,
): Promise<Response | null> {
  return hitBucket(`${scope}:ip:${clientIp(request)}`, limit, windowMs);
}

/** Fixed-window limiter keyed by an app-controlled identifier (email, user id). */
export async function rateLimitKey(
  key: string,
  limit: number,
  windowMs: number,
): Promise<Response | null> {
  const safeKey = key.trim().toLowerCase().slice(0, 200);
  if (!safeKey) return tooMany(30);
  return hitBucket(safeKey, limit, windowMs);
}

export async function clearRateLimitKey(key: string): Promise<void> {
  const safeKey = key.trim().toLowerCase().slice(0, 200);
  if (!safeKey) return;
  try {
    await sql(`DELETE FROM rate_limits WHERE bucket_key = $1`, [safeKey]);
    await pruneExpiredRateLimits(50).catch((error) => {
      logServerError("rateLimit prune failed", error);
    });
  } catch (error) {
    logServerError("clearRateLimitKey failed", error);
  }
}

/** Read-only check used for lockouts without consuming a successful attempt. */
export async function isRateLimitExceeded(
  key: string,
  limit: number,
): Promise<Response | null> {
  const safeKey = key.trim().toLowerCase().slice(0, 200);
  if (!safeKey) return null;
  try {
    const rows = await sql<{ hit_count: number | string; reset_at: string }>(
      `SELECT hit_count, reset_at FROM rate_limits
       WHERE bucket_key = $1 AND reset_at > NOW()`,
      [safeKey],
    );
    const row = rows[0];
    if (!row) return null;
    if (Number(row.hit_count) >= limit) {
      const retryAfter = Math.max(
        1,
        Math.ceil((new Date(row.reset_at).getTime() - Date.now()) / 1000),
      );
      return tooMany(retryAfter);
    }
    return null;
  } catch (error) {
    logServerError("isRateLimitExceeded failed", error);
    // Fail closed so lockouts cannot be bypassed when the limiter DB is unhealthy.
    if (process.env.NODE_ENV === "production" || process.env.DATABASE_URL?.trim()) {
      return tooMany(30);
    }
    return null;
  }
}
