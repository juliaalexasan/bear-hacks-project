import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, getUserById } from "@/lib/auth";
import { findActiveEventByNormalizedUrl, listEvents } from "@/lib/data";
import { sql } from "@/lib/db";
import { guardMutation } from "@/lib/api-guard";
import { rateLimit } from "@/lib/rate-limit";
import { canModerateEvents, canPublishEventsDirectly } from "@/lib/roles";
import { logServerError } from "@/lib/secrets";
import { normalizeEventUrl, sanitizeHttpUrl } from "@/lib/urls";

export async function GET(request: Request) {
  const limited = await rateLimit(request, "events-list", 60, 60_000);
  if (limited) return limited;

  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const me = await getUserById(session.id);

  if (status === "pending") {
    if (!me || !canModerateEvents(me.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const events = await listEvents({ status: "pending" });
    return NextResponse.json({ events });
  }

  const events = await listEvents({ status: "approved" });
  return NextResponse.json({ events });
}

const createSchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().min(10).max(2000),
  location: z.string().max(200).optional(),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  url: z.string().min(1).max(500),
});

export async function POST(request: Request) {
  const blocked = await guardMutation(request, "events-create", 20);
  if (blocked) return blocked;

  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const me = await getUserById(session.id);
  if (!me) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  try {
    const body = createSchema.parse(await request.json());
    const safeUrl = sanitizeHttpUrl(body.url);
    if (!safeUrl) {
      return NextResponse.json(
        { error: "Official event URL must be an http or https link" },
        { status: 400 },
      );
    }

    const normalizedUrl = normalizeEventUrl(safeUrl);
    const duplicate = await findActiveEventByNormalizedUrl(normalizedUrl);
    if (duplicate) {
      return NextResponse.json(
        {
          error:
            duplicate.status === "approved"
              ? "This event link is already on the calendar."
              : "This event link was already submitted and is waiting for review.",
          duplicateId: duplicate.id,
          duplicateStatus: duplicate.status,
        },
        { status: 409 },
      );
    }

    const start = new Date(body.startDate);
    const end = new Date(body.endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return NextResponse.json({ error: "Invalid start/end dates" }, { status: 400 });
    }

    const status = canPublishEventsDirectly(me.role) ? "approved" : "pending";
    const id = crypto.randomUUID();

    await sql(
      `INSERT INTO hackathon_events
        (id, title, description, location, start_date, end_date, url, status, submitted_by, normalized_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        id,
        body.title.trim(),
        body.description.trim(),
        body.location?.trim() ?? "",
        start.toISOString(),
        end.toISOString(),
        safeUrl,
        status,
        session.id,
        normalizedUrl,
      ],
    );

    return NextResponse.json({ id, status }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid event data" }, { status: 400 });
    }
    const message = error instanceof Error ? error.message : "";
    if (message.toLowerCase().includes("idx_events_active_normalized_url")) {
      return NextResponse.json(
        { error: "This event link was already submitted." },
        { status: 409 },
      );
    }
    logServerError("events failed", error);
    return NextResponse.json({ error: "Could not submit event" }, { status: 500 });
  }
}
