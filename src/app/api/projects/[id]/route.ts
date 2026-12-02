import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getProject, listComments } from "@/lib/data";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const limited = await rateLimit(request, "projects-get", 60, 60_000);
  if (limited) return limited;

  const { id } = await context.params;
  const session = await getSession();
  const project = await getProject(id, session?.id);
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const comments = await listComments({ projectId: id });
  return NextResponse.json({ project, comments });
}
