import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { sql } from "@/lib/db";
import { guardMutation } from "@/lib/api-guard";
import { logServerError } from "@/lib/secrets";

const schema = z.object({
  projectId: z.string().optional(),
  ideaId: z.string().optional(),
}).refine((v) => Boolean(v.projectId) !== Boolean(v.ideaId), {
  message: "Provide exactly one of projectId or ideaId",
});

export async function POST(request: Request) {
  const blocked = await guardMutation(request, "bookmarks", 60);
  if (blocked) return blocked;

  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  try {
    const body = schema.parse(await request.json());
    const existing = await sql<{ id: string }>(
      body.projectId
        ? `SELECT id FROM bookmarks WHERE user_id = $1 AND project_id = $2`
        : `SELECT id FROM bookmarks WHERE user_id = $1 AND idea_id = $2`,
      [session.id, body.projectId ?? body.ideaId],
    );

    if (existing[0]) {
      await sql(`DELETE FROM bookmarks WHERE id = $1`, [existing[0].id]);
      return NextResponse.json({ bookmarked: false });
    }

    await sql(
      `INSERT INTO bookmarks (id, user_id, project_id, idea_id) VALUES ($1, $2, $3, $4)`,
      [crypto.randomUUID(), session.id, body.projectId ?? null, body.ideaId ?? null],
    );
    return NextResponse.json({ bookmarked: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid bookmark payload" }, { status: 400 });
    }
    logServerError("bookmarks failed", error);
    return NextResponse.json({ error: "Could not update bookmark" }, { status: 500 });
  }
}
