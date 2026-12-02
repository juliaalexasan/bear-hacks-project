/** Shared production checks for environment-backed credentials. */

const MIN_AUTH_SECRET_LENGTH = 32;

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

/** Call once on boot in production to fail fast on weak/missing secrets. */
export function assertProductionSecrets() {
  if (!isHostedRuntime()) return;
  requireAuthSecretValue();
  if (!process.env.DATABASE_URL?.trim() && process.env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL is required in production");
  }
}

/** Never put connection strings, tokens, or raw Error objects into logs. */
export function logServerError(scope: string, error: unknown) {
  const raw = error instanceof Error ? error.message : "unknown error";
  const message = raw
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted]")
    .replace(/\b(Bearer|token|password|secret)\s*[:=]\s*\S+/gi, "$1=[redacted]");
  console.error(`${scope}: ${message}`);
}
