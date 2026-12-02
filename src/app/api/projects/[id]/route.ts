import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getProject, listComments } from "@/lib/data";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const session = await getSession();
  const project = await getProject(id, session?.id);
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const comments = await listComments({ projectId: id });
  return NextResponse.json({ project, comments });
}
