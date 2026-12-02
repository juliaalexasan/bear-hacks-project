import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import {
  CSRF_COOKIE,
  CSRF_HEADER,
  CSRF_REQUESTED_WITH,
  CSRF_REQUESTED_WITH_VALUE,
} from "@/lib/csrf-constants";

export {
  CSRF_COOKIE,
  CSRF_HEADER,
  CSRF_REQUESTED_WITH,
  CSRF_REQUESTED_WITH_VALUE,
} from "@/lib/csrf-constants";

function candidateHosts(request: Request): string[] {
  const values = [
    request.headers.get("x-forwarded-host"),
    request.headers.get("host"),
  ];
  const hosts: string[] = [];
  for (const value of values) {
    if (!value) continue;
    for (const part of value.split(",")) {
      const host = part.trim().toLowerCase();
      if (host) hosts.push(host);
    }
  }
  return hosts;
}

function readCookie(request: Request, name: string): string | null {
  const raw = request.headers.get("cookie");
  if (!raw) return null;
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return null;
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function isHostedRuntime() {
  return process.env.NODE_ENV === "production" || Boolean(process.env.DATABASE_URL?.trim());
}

/** Block cross-site state changes that only rely on the session cookie. */
export function requireCsrf(request: Request): NextResponse | null {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return null;

  const cookieToken = readCookie(request, CSRF_COOKIE);
  const headerToken = request.headers.get(CSRF_HEADER)?.trim() ?? "";
  if (!cookieToken || !headerToken || !safeEqual(cookieToken, headerToken)) {
    return NextResponse.json({ error: "Invalid CSRF token" }, { status: 403 });
  }

  // Keep the custom header as an extra browser barrier, not the sole secret.
  if (request.headers.get(CSRF_REQUESTED_WITH) !== CSRF_REQUESTED_WITH_VALUE) {
    return NextResponse.json({ error: "Missing CSRF header" }, { status: 403 });
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    if (isHostedRuntime()) {
      return NextResponse.json({ error: "Missing origin" }, { status: 403 });
    }
    return null;
  }

  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const hosts = candidateHosts(request);
  if (hosts.includes(originHost)) return null;

  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin") return null;

  return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
}
