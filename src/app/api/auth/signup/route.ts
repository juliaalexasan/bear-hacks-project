import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession, getUserByEmail, hashPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(120),
  password: z.string().min(6).max(100),
  major: z.string().max(120).optional(),
  githubUsername: z.string().max(80).optional(),
});

export async function POST(request: Request) {
  const limited = rateLimit(request, "auth-signup", 5, 60_000);
  if (limited) return limited;

  try {
    const body = schema.parse(await request.json());
    const existing = await getUserByEmail(body.email);
    if (existing) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const id = crypto.randomUUID();
    const passwordHash = await hashPassword(body.password);
    await sql(
      `INSERT INTO users (id, email, password_hash, name, major, github_username, skills)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        id,
        body.email.toLowerCase(),
        passwordHash,
        body.name.trim(),
        body.major?.trim() ?? "",
        body.githubUsername?.trim() ?? "",
        "[]",
      ],
    );

    await createSession({ id, email: body.email.toLowerCase(), name: body.name.trim() });
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid signup data" }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: "Signup failed" }, { status: 500 });
  }
}
