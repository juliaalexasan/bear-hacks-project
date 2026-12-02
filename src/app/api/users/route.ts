import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listUsers } from "@/lib/data";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const limited = await rateLimit(request, "users-list", 60, 60_000);
  if (limited) return limited;

  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const users = await listUsers({
    q: searchParams.get("q") ?? undefined,
    skill: searchParams.get("skill") ?? undefined,
    excludeId: session.id,
  });
  return NextResponse.json({ users });
}
