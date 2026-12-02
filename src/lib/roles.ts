import { timingSafeEqual } from "node:crypto";

export type UserRole = "user" | "organizer" | "admin";

export function parseRole(value: unknown): UserRole {
  if (value === "admin" || value === "organizer") return value;
  return "user";
}

export function adminEmailsFromEnv(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

/** Role comes only from the database — never auto-elevated by email alone. */
export function resolveRole(_email: string | undefined, storedRole: unknown): UserRole {
  return parseRole(storedRole);
}

export function isReservedAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return Boolean(normalized) && adminEmailsFromEnv().includes(normalized);
}

export function adminInviteMatches(provided: string | undefined): boolean {
  const expected = process.env.ADMIN_INVITE_CODE?.trim() ?? "";
  const given = provided?.trim() ?? "";
  // Empty or short invite codes fail closed (no admin self-signup).
  if (!expected || expected.length < 16 || !given) return false;
  const left = Buffer.from(given);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function canModerateEvents(role: UserRole) {
  return role === "admin";
}

export function canPublishEventsDirectly(role: UserRole) {
  return role === "admin" || role === "organizer";
}
