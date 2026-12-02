import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession, getUserByEmail, verifyPassword } from "@/lib/auth";
import { guardMutation } from "@/lib/api-guard";
import { toPublicUser } from "@/lib/types";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const blocked = await guardMutation(request, "auth-login", 10);
  if (blocked) return blocked;

  try {
    const body = schema.parse(await request.json());
    const found = await getUserByEmail(body.email);
    if (!found || !(await verifyPassword(body.password, found.passwordHash))) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const email = found.user.email ?? body.email.toLowerCase();
    await createSession({
      id: found.user.id,
      email,
      name: found.user.name,
    });

    // Return email only to the authenticated account holder.
    return NextResponse.json({
      ok: true,
      user: { ...toPublicUser(found.user), email },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid login data" }, { status: 400 });
    }
    console.error(error);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
