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

export function resolveRole(email: string | undefined, storedRole: unknown): UserRole {
  const stored = parseRole(storedRole);
  if (stored === "admin") return "admin";
  const emailLower = email?.trim().toLowerCase() ?? "";
  if (emailLower && adminEmailsFromEnv().includes(emailLower)) return "admin";
  return stored;
}

export function canModerateEvents(role: UserRole) {
  return role === "admin";
}

export function canPublishEventsDirectly(role: UserRole) {
  return role === "admin" || role === "organizer";
}
