import { NextResponse } from "next/server";
import { requireCsrf } from "@/lib/csrf";
import { rateLimit } from "@/lib/rate-limit";

/** Shared checks for state-changing API routes. */
export async function guardMutation(
  request: Request,
  scope: string,
  limit = 60,
  windowMs = 60_000,
): Promise<NextResponse | Response | null> {
  const limited = await rateLimit(request, scope, limit, windowMs);
  if (limited) return limited;
  return requireCsrf(request);
}
