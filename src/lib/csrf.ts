import { NextResponse } from "next/server";

const CSRF_HEADER = "x-requested-with";
const CSRF_VALUE = "BearHacks";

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

/** Block cross-site state changes that only rely on the session cookie. */
export function requireCsrf(request: Request): NextResponse | null {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return null;

  // Custom header can't be set by simple cross-site form posts.
  if (request.headers.get(CSRF_HEADER) !== CSRF_VALUE) {
    return NextResponse.json({ error: "Missing CSRF header" }, { status: 403 });
  }

  const origin = request.headers.get("origin");
  if (!origin) return null;

  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const hosts = candidateHosts(request);
  if (hosts.includes(originHost)) return null;

  // Behind some hosts, Host/X-Forwarded-Host can differ from the browser Origin
  // even for same-page fetches. Trust the browser's same-origin signal then.
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return null;

  return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
}

export { CSRF_HEADER, CSRF_VALUE };
