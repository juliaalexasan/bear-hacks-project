import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listUsers } from "@/lib/data";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const session = await getSession();
  const users = await listUsers({
    q: searchParams.get("q") ?? undefined,
    skill: searchParams.get("skill") ?? undefined,
    excludeId: session?.id,
  });
  return NextResponse.json({ users });
}
