import { sql, parseJsonArray } from "@/lib/db";
import type { Comment, HackathonEvent, Idea, Project, User } from "@/lib/types";
import { mapUser } from "@/lib/auth";
import { toPublicUser } from "@/lib/types";
import { sanitizeHttpUrl } from "@/lib/urls";

function toIsoString(val: unknown): string {
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? "" : val.toISOString();
  }
  if (typeof val === "string") {
    const parsed = new Date(val);
    return Number.isNaN(parsed.getTime()) ? val : parsed.toISOString();
  }
  return "";
}


function mapProject(row: Record<string, unknown>, viewerId?: string | null): Project {
  return {
    id: String(row.id),
    title: String(row.title),
    description: String(row.description),
    category: String(row.category),
    imageUrl: sanitizeHttpUrl(String(row.image_url ?? "")),
    techStack: parseJsonArray(row.tech_stack),
    authorId: String(row.author_id),
    authorName: row.author_name ? String(row.author_name) : undefined,
    featured: Boolean(row.featured),
    likes: Number(row.likes ?? 0),
    comments: Number(row.comments ?? 0),
    bookmarked: viewerId ? Boolean(row.bookmarked) : undefined,
    liked: viewerId ? Boolean(row.liked) : undefined,
    createdAt: String(row.created_at ?? ""),
  };
}

function mapIdea(row: Record<string, unknown>, viewerId?: string | null): Idea {
  return {
    id: String(row.id),
    title: String(row.title),
    description: String(row.description),
    category: String(row.category),
    imageUrl: sanitizeHttpUrl(String(row.image_url ?? "")),
    authorId: String(row.author_id),
    authorName: row.author_name ? String(row.author_name) : undefined,
    likes: Number(row.likes ?? 0),
    comments: Number(row.comments ?? 0),
    bookmarked: viewerId ? Boolean(row.bookmarked) : undefined,
    liked: viewerId ? Boolean(row.liked) : undefined,
    createdAt: String(row.created_at ?? ""),
  };
}

export async function listProjects(opts: {
  q?: string;
  category?: string;
  featured?: boolean;
  authorId?: string;
  viewerId?: string | null;
}) {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (opts.q?.trim()) {
    params.push(`%${opts.q.trim().toLowerCase()}%`);
    clauses.push(`(lower(p.title) LIKE $${params.length} OR lower(p.description) LIKE $${params.length} OR lower(p.tech_stack) LIKE $${params.length})`);
  }
  if (opts.category && opts.category !== "All") {
    params.push(opts.category);
    clauses.push(`p.category = $${params.length}`);
  }
  if (opts.featured) {
    clauses.push(`p.featured = TRUE`);
  }
  if (opts.authorId) {
    params.push(opts.authorId);
    clauses.push(`p.author_id = $${params.length}`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const viewerParam = opts.viewerId ? opts.viewerId : null;
  params.push(viewerParam);
  const viewerIdx = params.length;

  const rows = await sql<Record<string, unknown>>(
    `SELECT p.*, u.name AS author_name,
      (SELECT COUNT(*)::int FROM likes l WHERE l.project_id = p.id) AS likes,
      (SELECT COUNT(*)::int FROM comments c WHERE c.project_id = p.id) AS comments,
      EXISTS(SELECT 1 FROM bookmarks b WHERE b.project_id = p.id AND b.user_id = $${viewerIdx}) AS bookmarked,
      EXISTS(SELECT 1 FROM likes l WHERE l.project_id = p.id AND l.user_id = $${viewerIdx}) AS liked
     FROM projects p
     JOIN users u ON u.id = p.author_id
     ${where}
     ORDER BY p.created_at DESC
     LIMIT 100`,
    params,
  );

  return rows.map((row) => mapProject(row, opts.viewerId));
}

export async function getProject(id: string, viewerId?: string | null) {
  const viewerParam = viewerId ?? null;
  const rows = await sql<Record<string, unknown>>(
    `SELECT p.*, u.name AS author_name,
      (SELECT COUNT(*)::int FROM likes l WHERE l.project_id = p.id) AS likes,
      (SELECT COUNT(*)::int FROM comments c WHERE c.project_id = p.id) AS comments,
      EXISTS(SELECT 1 FROM bookmarks b WHERE b.project_id = p.id AND b.user_id = $2) AS bookmarked,
      EXISTS(SELECT 1 FROM likes l WHERE l.project_id = p.id AND l.user_id = $2) AS liked
     FROM projects p
     JOIN users u ON u.id = p.author_id
     WHERE p.id = $1
     LIMIT 1`,
    [id, viewerParam],
  );
  return rows[0] ? mapProject(rows[0], viewerId) : null;
}

export async function listIdeas(opts: {
  q?: string;
  category?: string;
  viewerId?: string | null;
}) {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (opts.q?.trim()) {
    params.push(`%${opts.q.trim().toLowerCase()}%`);
    clauses.push(`(lower(i.title) LIKE $${params.length} OR lower(i.description) LIKE $${params.length})`);
  }
  if (opts.category && opts.category !== "All") {
    params.push(opts.category);
    clauses.push(`i.category = $${params.length}`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  params.push(opts.viewerId ?? null);
  const viewerIdx = params.length;

  const rows = await sql<Record<string, unknown>>(
    `SELECT i.*, u.name AS author_name,
      (SELECT COUNT(*)::int FROM likes l WHERE l.idea_id = i.id) AS likes,
      (SELECT COUNT(*)::int FROM comments c WHERE c.idea_id = i.id) AS comments,
      EXISTS(SELECT 1 FROM bookmarks b WHERE b.idea_id = i.id AND b.user_id = $${viewerIdx}) AS bookmarked,
      EXISTS(SELECT 1 FROM likes l WHERE l.idea_id = i.id AND l.user_id = $${viewerIdx}) AS liked
     FROM ideas i
     JOIN users u ON u.id = i.author_id
     ${where}
     ORDER BY i.created_at DESC
     LIMIT 100`,
    params,
  );

  return rows.map((row) => mapIdea(row, opts.viewerId));
}

export async function listUsers(opts: { q?: string; skill?: string; excludeId?: string }) {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (opts.excludeId) {
    params.push(opts.excludeId);
    clauses.push(`id <> $${params.length}`);
  }
  if (opts.q?.trim()) {
    params.push(`%${opts.q.trim().toLowerCase()}%`);
    clauses.push(
      `(lower(name) LIKE $${params.length} OR lower(major) LIKE $${params.length} OR lower(skills) LIKE $${params.length} OR lower(bio) LIKE $${params.length})`,
    );
  }
  if (opts.skill && opts.skill !== "All") {
    params.push(`%${opts.skill}%`);
    clauses.push(`skills LIKE $${params.length}`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  // Never select email for directory/search responses.
  const rows = await sql<Record<string, unknown>>(
    `SELECT id, name, major, bio, avatar_url, cover_url, github_username, skills, role, created_at
     FROM users
     ${where}
     ORDER BY name ASC
     LIMIT 100`,
    params,
  );

  return rows.map((row) => toPublicUser(mapUser(row, false)));
}

function mapEvent(row: Record<string, unknown>): HackathonEvent {
  const status = String(row.status ?? "approved");
  return {
    id: String(row.id),
    title: String(row.title),
    description: String(row.description),
    location: String(row.location ?? ""),
    startDate: toIsoString(row.start_date),
    endDate: toIsoString(row.end_date),
    url: sanitizeHttpUrl(String(row.url ?? "")),
    status:
      status === "pending" || status === "rejected" || status === "approved"
        ? status
        : "approved",
    submittedBy: row.submitted_by ? String(row.submitted_by) : null,
    submitterName: row.submitter_name ? String(row.submitter_name) : null,
    normalizedUrl: String(row.normalized_url ?? ""),
    rejectionReason: String(row.rejection_reason ?? ""),
  };
}

export async function listEvents(opts?: {
  status?: "pending" | "approved" | "rejected" | "all";
}): Promise<HackathonEvent[]> {
  const status = opts?.status ?? "approved";
  if (status === "all") {
    const rows = await sql<Record<string, unknown>>(
      `SELECT e.*, u.name AS submitter_name
       FROM hackathon_events e
       LEFT JOIN users u ON u.id = e.submitted_by
       ORDER BY e.start_date ASC
       LIMIT 100`,
    );
    return rows.map(mapEvent);
  }

  const rows = await sql<Record<string, unknown>>(
    `SELECT e.*, u.name AS submitter_name
     FROM hackathon_events e
     LEFT JOIN users u ON u.id = e.submitted_by
     WHERE e.status = $1
     ORDER BY e.start_date ASC
     LIMIT 100`,
    [status],
  );
  return rows.map(mapEvent);
}

export async function findActiveEventByNormalizedUrl(normalizedUrl: string) {
  if (!normalizedUrl) return null;
  const rows = await sql<Record<string, unknown>>(
    `SELECT e.*, u.name AS submitter_name
     FROM hackathon_events e
     LEFT JOIN users u ON u.id = e.submitted_by
     WHERE e.normalized_url = $1 AND e.status IN ('pending', 'approved')
     LIMIT 1`,
    [normalizedUrl],
  );
  return rows[0] ? mapEvent(rows[0]) : null;
}

export async function listComments(opts: { projectId?: string; ideaId?: string }): Promise<Comment[]> {
  const clauses: string[] = [];
  const params: unknown[] = [];
  if (opts.projectId) {
    params.push(opts.projectId);
    clauses.push(`c.project_id = $${params.length}`);
  }
  if (opts.ideaId) {
    params.push(opts.ideaId);
    clauses.push(`c.idea_id = $${params.length}`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = await sql<Record<string, unknown>>(
    `SELECT c.*, u.name AS user_name
     FROM comments c
     JOIN users u ON u.id = c.user_id
     ${where}
     ORDER BY c.created_at ASC
     LIMIT 200`,
    params,
  );
  return rows.map((row) => ({
    id: String(row.id),
    content: String(row.content),
    userId: String(row.user_id),
    userName: String(row.user_name),
    projectId: row.project_id ? String(row.project_id) : null,
    ideaId: row.idea_id ? String(row.idea_id) : null,
    createdAt: String(row.created_at),
  }));
}

export async function getConnectionStatus(fromId: string, toId: string) {
  const rows = await sql<{ status: string }>(
    `SELECT status FROM connections
     WHERE (from_user_id = $1 AND to_user_id = $2)
        OR (from_user_id = $2 AND to_user_id = $1)
     LIMIT 1`,
    [fromId, toId],
  );
  return rows[0]?.status ?? null;
}

export type { User };
