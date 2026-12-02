import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { listComments } from "@/lib/data";
import { sql } from "@/lib/db";
import { guardMutation } from "@/lib/api-guard";
import { rateLimit } from "@/lib/rate-limit";
import { logServerError } from "@/lib/secrets";

const schema = z.object({
  content: z.string().min(1).max(1000),
  projectId: z.string().optional(),
  ideaId: z.string().optional(),
}).refine((v) => Boolean(v.projectId) !== Boolean(v.ideaId), {
  message: "Provide exactly one of projectId or ideaId",
});

export async function GET(request: Request) {
  const limited = await rateLimit(request, "comments-list", 60, 60_000);
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId") ?? undefined;
  const ideaId = searchParams.get("ideaId") ?? undefined;
  if (!projectId && !ideaId) {
    return NextResponse.json({ error: "projectId or ideaId required" }, { status: 400 });
  }

  // Idea board is members-only; project showcase comments stay readable.
  if (ideaId) {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }
  }

  const comments = await listComments({ projectId, ideaId });
  return NextResponse.json({ comments });
}

export async function POST(request: Request) {
  const blocked = await guardMutation(request, "comments-create", 30);
  if (blocked) return blocked;

  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  try {
    const body = schema.parse(await request.json());
    const id = crypto.randomUUID();
    await sql(
      `INSERT INTO comments (id, content, user_id, project_id, idea_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, body.content.trim(), session.id, body.projectId ?? null, body.ideaId ?? null],
    );
    const comments = await listComments({
      projectId: body.projectId,
      ideaId: body.ideaId,
    });
    return NextResponse.json({ id, comments }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid comment" }, { status: 400 });
    }
    logServerError("comments failed", error);
    return NextResponse.json({ error: "Could not post comment" }, { status: 500 });
  }
}
