/** Allow only http(s) URLs for user-supplied links. */
export function sanitizeHttpUrl(value: string | null | undefined): string {
  const raw = value?.trim() ?? "";
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.toString();
  } catch {
    return "";
  }
}

const TRACKING_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
];

/** Normalize event links so the same official page dedupes cleanly. */
export function normalizeEventUrl(value: string | null | undefined): string {
  const safe = sanitizeHttpUrl(value);
  if (!safe) return "";
  try {
    const url = new URL(safe);
    url.hash = "";
    url.username = "";
    url.password = "";
    for (const key of TRACKING_PARAMS) url.searchParams.delete(key);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const path = url.pathname.replace(/\/+$/, "");
    const query = url.searchParams.toString();
    return `${url.protocol}//${host}${path}${query ? `?${query}` : ""}`;
  } catch {
    return "";
  }
}
