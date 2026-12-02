import { NextResponse } from "next/server";
import { getSession, getUserById } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ user: null });
  const user = await getUserById(session.id);
  return NextResponse.json({ user });
}
