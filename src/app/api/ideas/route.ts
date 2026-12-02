import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { listIdeas } from "@/lib/data";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const session = await getSession();
  const ideas = await listIdeas({
    q: searchParams.get("q") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    viewerId: session?.id,
  });
  return NextResponse.json({ ideas });
}

const createSchema = z.object({
  title: z.string().min(2).max(120),
  description: z.string().min(10).max(2000),
  category: z.enum(["Mobile", "Web", "AI"]),
  imageUrl: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  try {
    const body = createSchema.parse(await request.json());
    const id = crypto.randomUUID();
    await sql(
      `INSERT INTO ideas (id, title, description, category, author_id, image_url)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        id,
        body.title.trim(),
        body.description.trim(),
        body.category,
        session.id,
        body.imageUrl?.trim() ?? "",
      ],
    );
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid idea data" }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: "Could not create idea" }, { status: 500 });
  }
}
