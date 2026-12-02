import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { sql } from "@/lib/db";
import { guardMutation } from "@/lib/api-guard";
import { logServerError } from "@/lib/secrets";

const schema = z.object({
  toUserId: z.string().min(1),
});

export async function POST(request: Request) {
  const blocked = await guardMutation(request, "connections", 30);
  if (blocked) return blocked;

  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  try {
    const body = schema.parse(await request.json());
    if (body.toUserId === session.id) {
      return NextResponse.json({ error: "Cannot connect to yourself" }, { status: 400 });
    }

    const existing = await sql<{ id: string; status: string }>(
      `SELECT id, status FROM connections
       WHERE (from_user_id = $1 AND to_user_id = $2)
          OR (from_user_id = $2 AND to_user_id = $1)
       LIMIT 1`,
      [session.id, body.toUserId],
    );

    if (existing[0]) {
      return NextResponse.json({ status: existing[0].status, already: true });
    }

    await sql(
      `INSERT INTO connections (id, from_user_id, to_user_id, status)
       VALUES ($1, $2, $3, 'pending')`,
      [crypto.randomUUID(), session.id, body.toUserId],
    );

    return NextResponse.json({ status: "pending" }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid connection request" }, { status: 400 });
    }
    logServerError("connections failed", error);
    return NextResponse.json({ error: "Could not send connection" }, { status: 500 });
  }
}
