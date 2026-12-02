import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { listEvents } from "@/lib/data";
import { sql } from "@/lib/db";
import { sanitizeHttpUrl } from "@/lib/urls";
import { guardMutation } from "@/lib/api-guard";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const limited = rateLimit(request, "events-list", 60, 60_000);
  if (limited) return limited;

  const events = await listEvents();
  return NextResponse.json({ events });
}

const schema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().min(10).max(2000),
  location: z.string().max(200).optional(),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  url: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  const blocked = guardMutation(request, "events-create", 20);
  if (blocked) return blocked;

  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  try {
    const body = schema.parse(await request.json());
    const safeUrl = sanitizeHttpUrl(body.url);
    if (body.url?.trim() && !safeUrl) {
      return NextResponse.json(
        { error: "Event URL must be an http or https link" },
        { status: 400 },
      );
    }

    const id = crypto.randomUUID();
    await sql(
      `INSERT INTO hackathon_events (id, title, description, location, start_date, end_date, url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        id,
        body.title.trim(),
        body.description.trim(),
        body.location?.trim() ?? "",
        body.startDate,
        body.endDate,
        safeUrl,
      ],
    );
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid event data" }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: "Could not create event" }, { status: 500 });
  }
}
