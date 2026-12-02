import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, getUserById } from "@/lib/auth";
import { sql } from "@/lib/db";
import { guardMutation } from "@/lib/api-guard";
import { canModerateEvents } from "@/lib/roles";
import { logServerError } from "@/lib/secrets";

const reviewSchema = z.object({
  action: z.enum(["approve", "reject"]),
  rejectionReason: z.string().max(500).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const blocked = await guardMutation(request, "events-review", 30);
  if (blocked) return blocked;

  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const me = await getUserById(session.id);
  if (!me || !canModerateEvents(me.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const body = reviewSchema.parse(await request.json());
    const existing = await sql<{ id: string; status: string }>(
      `SELECT id, status FROM hackathon_events WHERE id = $1`,
      [id],
    );
    if (!existing[0]) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (existing[0].status !== "pending") {
      return NextResponse.json({ error: "Only pending events can be reviewed" }, { status: 400 });
    }

    if (body.action === "approve") {
      await sql(
        `UPDATE hackathon_events
         SET status = 'approved', rejection_reason = ''
         WHERE id = $1`,
        [id],
      );
      return NextResponse.json({ ok: true, status: "approved" });
    }

    await sql(
      `UPDATE hackathon_events
       SET status = 'rejected', rejection_reason = $2
       WHERE id = $1`,
      [id, body.rejectionReason?.trim() ?? ""],
    );
    return NextResponse.json({ ok: true, status: "rejected" });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid review payload" }, { status: 400 });
    }
    logServerError("event moderation failed", error);
    return NextResponse.json({ error: "Could not review event" }, { status: 500 });
  }
}
