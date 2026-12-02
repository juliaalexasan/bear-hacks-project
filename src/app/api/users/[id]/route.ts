import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession, getUserById } from "@/lib/auth";
import { getConnectionStatus, listProjects } from "@/lib/data";
import { sql } from "@/lib/db";
import { toPublicUser } from "@/lib/types";
import { sanitizeHttpUrl } from "@/lib/urls";
import { guardMutation } from "@/lib/api-guard";
import { rateLimit } from "@/lib/rate-limit";
import { logServerError } from "@/lib/secrets";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const limited = await rateLimit(request, "users-get", 60, 60_000);
  if (limited) return limited;

  const { id } = await context.params;
  const session = await getSession();
  const user = await getUserById(id);
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const projects = await listProjects({ authorId: id, viewerId: session?.id });
  const connectionStatus =
    session && session.id !== id ? await getConnectionStatus(session.id, id) : null;

  const safeUser = session?.id === id ? user : toPublicUser(user);
  return NextResponse.json({ user: safeUser, projects, connectionStatus });
}

const updateSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  major: z.string().max(120).optional(),
  bio: z.string().max(2000).optional(),
  githubUsername: z.string().max(80).optional(),
  skills: z.array(z.string()).max(20).optional(),
  coverUrl: z.string().max(500).optional(),
  avatarUrl: z.string().max(500).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const blocked = await guardMutation(request, "users-patch", 30);
  if (blocked) return blocked;

  const { id } = await context.params;
  const session = await getSession();
  if (!session || session.id !== id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = updateSchema.parse(await request.json());
    const current = await getUserById(id);
    if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const nextCover =
      body.coverUrl === undefined ? current.coverUrl : sanitizeHttpUrl(body.coverUrl);
    const nextAvatar =
      body.avatarUrl === undefined ? current.avatarUrl : sanitizeHttpUrl(body.avatarUrl);

    if (body.coverUrl?.trim() && !nextCover) {
      return NextResponse.json({ error: "Cover URL must be http or https" }, { status: 400 });
    }
    if (body.avatarUrl?.trim() && !nextAvatar) {
      return NextResponse.json({ error: "Avatar URL must be http or https" }, { status: 400 });
    }

    await sql(
      `UPDATE users SET
        name = $1,
        major = $2,
        bio = $3,
        github_username = $4,
        skills = $5,
        cover_url = $6,
        avatar_url = $7
       WHERE id = $8`,
      [
        body.name?.trim() ?? current.name,
        body.major?.trim() ?? current.major,
        body.bio?.trim() ?? current.bio,
        body.githubUsername?.trim() ?? current.githubUsername,
        JSON.stringify(body.skills ?? current.skills),
        nextCover,
        nextAvatar,
        id,
      ],
    );

    const user = await getUserById(id);
    return NextResponse.json({ user });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid profile data" }, { status: 400 });
    }
    logServerError("user update failed", error);
    return NextResponse.json({ error: "Could not update profile" }, { status: 500 });
  }
}
