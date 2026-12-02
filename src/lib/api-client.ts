import { CSRF_HEADER, CSRF_VALUE } from "@/lib/csrf";

/** Same-origin fetch helper that attaches the CSRF header on mutations. */
export function apiFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (method !== "GET" && method !== "HEAD") {
    headers.set(CSRF_HEADER, CSRF_VALUE);
    if (!headers.has("Content-Type") && init.body && !(init.body instanceof FormData)) {
      headers.set("Content-Type", "application/json");
    }
  }
  return fetch(input, { ...init, headers, credentials: "same-origin" });
}
