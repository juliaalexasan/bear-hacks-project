import { NextResponse } from "next/server";

const CSRF_HEADER = "x-requested-with";
const CSRF_VALUE = "BearHacks";

/** Block cross-site state changes that only rely on the session cookie. */
export function requireCsrf(request: Request): NextResponse | null {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return null;

  if (request.headers.get(CSRF_HEADER) !== CSRF_VALUE) {
    return NextResponse.json({ error: "Missing CSRF header" }, { status: 403 });
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
    }
  }

  return null;
}

export { CSRF_HEADER, CSRF_VALUE };
