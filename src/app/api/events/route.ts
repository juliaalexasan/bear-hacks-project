import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listEvents } from "@/lib/data";
import { rateLimit } from "@/lib/rate-limit";

/**
 * Calendar entries are curated (migrations / ops), not self-service.
 * Authenticated read-only access mirrors the Calendar page gate.
 */
export async function GET(request: Request) {
  const limited = await rateLimit(request, "events-list", 60, 60_000);
  if (limited) return limited;

  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const events = await listEvents();
  return NextResponse.json({ events });
}
