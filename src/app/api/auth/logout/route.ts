import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";

export async function POST(request: Request) {
  const blocked = await guardMutation(request, "auth-logout", 30);
  if (blocked) return blocked;

  await destroySession();
  return NextResponse.json({ ok: true });
}
