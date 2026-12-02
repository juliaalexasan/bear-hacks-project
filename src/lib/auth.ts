import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { sql, parseJsonArray } from "@/lib/db";
import { requireAuthSecretValue } from "@/lib/secrets";
import type { User } from "@/lib/types";
import { sanitizeHttpUrl } from "@/lib/urls";
import { resolveRole } from "@/lib/roles";

const COOKIE = "bear_hacks_session";

let ephemeralLocalSecret: Uint8Array | undefined;

function getSecret() {
  const configured = process.env.AUTH_SECRET?.trim() ?? "";
  if (configured) {
    // Always enforce strength when an explicit secret is provided.
    return new TextEncoder().encode(requireAuthSecretValue());
  }

  const hosted =
    process.env.NODE_ENV === "production" || Boolean(process.env.DATABASE_URL?.trim());
  if (hosted) {
    throw new Error("AUTH_SECRET is required");
  }

  // Local-only: random in-memory secret (not stored in source).
  ephemeralLocalSecret ??= crypto.getRandomValues(new Uint8Array(32));
  return ephemeralLocalSecret;
}

export type SessionUser = {
  id: string;
  email: string;
  name: string;
};

function mapUser(row: Record<string, unknown>, includeEmail = true): User {
  const email = row.email != null ? String(row.email) : undefined;
  const user: User = {
    id: String(row.id),
    name: String(row.name),
    major: String(row.major ?? ""),
    bio: String(row.bio ?? ""),
    avatarUrl: sanitizeHttpUrl(String(row.avatar_url ?? "")),
    coverUrl: sanitizeHttpUrl(String(row.cover_url ?? "")),
    githubUsername: String(row.github_username ?? ""),
    skills: parseJsonArray(row.skills),
    role: resolveRole(email, row.role),
    createdAt: String(row.created_at ?? ""),
  };
  if (includeEmail && email) {
    user.email = email;
  }
  return user;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSession(user: SessionUser) {
  const token = await new SignJWT({
    sub: user.id,
    email: user.email,
    name: user.name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(getSecret());

  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.sub || typeof payload.email !== "string" || typeof payload.name !== "string") {
      return null;
    }
    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
    };
  } catch {
    return null;
  }
}

export async function requireSession() {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHORIZED");
  return session;
}

export async function getUserById(id: string): Promise<User | null> {
  const rows = await sql<Record<string, unknown>>(
    `SELECT id, email, name, major, bio, avatar_url, cover_url, github_username, skills, role, created_at
     FROM users WHERE id = $1`,
    [id],
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function getUserByEmail(email: string) {
  const rows = await sql<Record<string, unknown>>(
    `SELECT id, email, name, major, bio, avatar_url, cover_url, github_username, skills, role, password_hash, created_at
     FROM users WHERE lower(email) = lower($1)`,
    [email],
  );
  if (!rows[0]) return null;
  return {
    user: mapUser(rows[0]),
    passwordHash: String(rows[0].password_hash),
  };
}

export { mapUser };
