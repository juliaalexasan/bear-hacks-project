import {
  CSRF_COOKIE,
  CSRF_HEADER,
  CSRF_REQUESTED_WITH,
  CSRF_REQUESTED_WITH_VALUE,
} from "@/lib/csrf-constants";

function readCsrfCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${CSRF_COOKIE.replace(/[$()*+.?[\\\]^{|}]/g, "\\$&")}=([^;]*)`),
  );
  return match ? decodeURIComponent(match[1]) : null;
}

/** Same-origin fetch helper that attaches CSRF cookie + headers on mutations. */
export function apiFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (method !== "GET" && method !== "HEAD") {
    const token = readCsrfCookie();
    if (token) headers.set(CSRF_HEADER, token);
    headers.set(CSRF_REQUESTED_WITH, CSRF_REQUESTED_WITH_VALUE);
    if (!headers.has("Content-Type") && init.body && !(init.body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }
  }
  return fetch(input, { ...init, headers, credentials: "same-origin" });
}
