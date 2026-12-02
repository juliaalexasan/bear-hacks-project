/** Shared production checks for environment-backed credentials. */

const MIN_AUTH_SECRET_LENGTH = 32;
const MIN_ADMIN_INVITE_LENGTH = 16;

function isHostedRuntime() {
  return (
    process.env.NODE_ENV === "production" ||
    Boolean(process.env.VERCEL) ||
    Boolean(process.env.DATABASE_URL?.trim())
  );
}

/** Reject short / missing signing secrets before sessions are minted. */
export function requireAuthSecretValue(): string {
  const secret = process.env.AUTH_SECRET?.trim() ?? "";
  if (secret) {
    if (secret.length < MIN_AUTH_SECRET_LENGTH) {
      throw new Error(
        `AUTH_SECRET must be at least ${MIN_AUTH_SECRET_LENGTH} characters`,
      );
    }
    return secret;
  }

  if (isHostedRuntime()) {
    throw new Error("AUTH_SECRET is required");
  }

  throw new Error("AUTH_SECRET is unset");
}

/**
 * When an invite code is configured, require a non-trivial value.
 * An empty invite code fails closed (no admin self-signup).
 */
export function assertAdminInviteConfiguredSafely() {
  const invite = process.env.ADMIN_INVITE_CODE?.trim() ?? "";
  if (!invite) return;
  if (invite.length < MIN_ADMIN_INVITE_LENGTH) {
    throw new Error(
      `ADMIN_INVITE_CODE must be at least ${MIN_ADMIN_INVITE_LENGTH} characters when set`,
    );
  }
}

/** Call once on boot in production to fail fast on weak/missing secrets. */
export function assertProductionSecrets() {
  if (!isHostedRuntime()) return;
  requireAuthSecretValue();
  assertAdminInviteConfiguredSafely();
  if (!process.env.DATABASE_URL?.trim() && process.env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL is required in production");
  }
}

/** Never put connection strings / env values into logs. */
export function logServerError(scope: string, error: unknown) {
  const message =
    error instanceof Error ? error.message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted]") : "unknown error";
  console.error(`${scope}: ${message}`);
}
