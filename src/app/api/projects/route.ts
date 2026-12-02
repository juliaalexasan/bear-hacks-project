import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { listProjects } from "@/lib/data";
import { sql } from "@/lib/db";
import { sanitizeHttpUrl } from "@/lib/urls";
import { guardMutation } from "@/lib/api-guard";
import { rateLimit } from "@/lib/rate-limit";
import { logServerError } from "@/lib/secrets";

export async function GET(request: Request) {
  const limited = await rateLimit(request, "projects-list", 60, 60_000);
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const session = await getSession();
  const projects = await listProjects({
    q: searchParams.get("q") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    featured: searchParams.get("featured") === "1",
    authorId: searchParams.get("authorId") ?? undefined,
    viewerId: session?.id,
  });
  return NextResponse.json({ projects });
}

const createSchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().min(10).max(2000),
  category: z.enum(["Mobile", "Web", "AI"]),
  techStack: z.array(z.string()).max(12).default([]),
  imageUrl: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  const blocked = await guardMutation(request, "projects-create", 30);
  if (blocked) return blocked;

  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  try {
    const body = createSchema.parse(await request.json());
    const imageUrl = sanitizeHttpUrl(body.imageUrl);
    if (body.imageUrl?.trim() && !imageUrl) {
      return NextResponse.json({ error: "Image URL must be http or https" }, { status: 400 });
    }

    const id = crypto.randomUUID();
    // Featured is staff/seed-only — never accept from self-service create.
    await sql(
      `INSERT INTO projects (id, title, description, category, tech_stack, author_id, featured, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, FALSE, $7)`,
      [
        id,
        body.title.trim(),
        body.description.trim(),
        body.category,
        JSON.stringify(body.techStack),
        session.id,
        imageUrl,
      ],
    );
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid project data" }, { status: 400 });
    }
    logServerError("projects failed", error);
    return NextResponse.json({ error: "Could not create project" }, { status: 500 });
  }
}
