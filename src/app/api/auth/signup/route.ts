import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession, getUserByEmail, hashPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import { guardMutation } from "@/lib/api-guard";
import { validatePassword } from "@/lib/password";
import { adminInviteMatches, isReservedAdminEmail } from "@/lib/roles";
import { logServerError } from "@/lib/secrets";

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(120),
  password: z.string().min(10).max(100),
  major: z.string().max(120).optional(),
  githubUsername: z
    .string()
    .max(39)
    .regex(/^[a-zA-Z0-9-]*$/, "Invalid GitHub username")
    .optional(),
  inviteCode: z.string().max(200).optional(),
});

const GENERIC_SIGNUP_ERROR = "Unable to create account with that email.";

export async function POST(request: Request) {
  const blocked = await guardMutation(request, "auth-signup", 5);
  if (blocked) return blocked;

  try {
    const body = schema.parse(await request.json());
    const passwordError = validatePassword(body.password);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const email = body.email.toLowerCase();
    let role: "user" | "admin" = "user";

    if (isReservedAdminEmail(email)) {
      if (!adminInviteMatches(body.inviteCode)) {
        // Same generic copy as other signup failures to avoid mailbox probing.
        return NextResponse.json({ error: GENERIC_SIGNUP_ERROR }, { status: 400 });
      }
      role = "admin";
    } else if (body.inviteCode?.trim()) {
      return NextResponse.json({ error: GENERIC_SIGNUP_ERROR }, { status: 400 });
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      return NextResponse.json({ error: GENERIC_SIGNUP_ERROR }, { status: 400 });
    }

    const id = crypto.randomUUID();
    const passwordHash = await hashPassword(body.password);
    await sql(
      `INSERT INTO users (id, email, password_hash, name, major, github_username, skills, role)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        id,
        email,
        passwordHash,
        body.name.trim(),
        body.major?.trim() ?? "",
        body.githubUsername?.trim() ?? "",
        "[]",
        role,
      ],
    );

    await createSession({ id, email, name: body.name.trim() });
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid signup data" }, { status: 400 });
    }
    logServerError("signup failed", error);
    return NextResponse.json({ error: "Signup failed" }, { status: 500 });
  }
}
