import { NextResponse } from "next/server";
import { z } from "zod";
import { createSession, getUserByEmail, verifyPassword } from "@/lib/auth";
import { requireCsrf } from "@/lib/csrf";
import {
  clearRateLimitKey,
  isRateLimitExceeded,
  rateLimit,
  rateLimitKey,
} from "@/lib/rate-limit";
import { logServerError } from "@/lib/secrets";
import { toPublicUser } from "@/lib/types";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const csrf = requireCsrf(request);
  if (csrf) return csrf;

  // Network-level throttle using trusted/edge IP selection.
  const ipLimited = await rateLimit(request, "auth-login-ip", 30, 15 * 60_000);
  if (ipLimited) return ipLimited;

  try {
    const body = schema.parse(await request.json());
    const email = body.email.toLowerCase();

    // Per-account attempt cap (cannot be bypassed by rotating IPs).
    const emailLimited = await rateLimitKey(`auth-login-email:${email}`, 10, 15 * 60_000);
    if (emailLimited) return emailLimited;

    const failKey = `auth-login-fail:${email}`;
    const locked = await isRateLimitExceeded(failKey, 5);
    if (locked) {
      return NextResponse.json(
        { error: "Too many failed sign-in attempts. Try again later." },
        {
          status: 429,
          headers: locked.headers,
        },
      );
    }

    const found = await getUserByEmail(email);
    if (!found || !(await verifyPassword(body.password, found.passwordHash))) {
      await rateLimitKey(failKey, 5, 15 * 60_000);
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    await clearRateLimitKey(failKey);

    const sessionEmail = found.user.email ?? email;
    await createSession({
      id: found.user.id,
      email: sessionEmail,
      name: found.user.name,
    });

    return NextResponse.json({
      ok: true,
      user: { ...toPublicUser(found.user), email: sessionEmail },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid login data" }, { status: 400 });
    }
    logServerError("login failed", error);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
