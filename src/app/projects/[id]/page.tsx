import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getProject, listComments } from "@/lib/data";
import { SkillPills } from "@/components/skill-pills";
import { CommentForm } from "@/components/comment-form";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  const project = await getProject(id, session?.id);
  if (!project) notFound();
  const comments = await listComments({ projectId: id });

  return (
    <div className="page-shell max-w-3xl space-y-6">
      <Link href="/projects" className="text-sm text-primary hover:underline">
        ← Back to showcase
      </Link>
      <div className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border/60">
        <div className="h-48 bg-gradient-to-br from-muted to-secondary/70" />
        <div className="space-y-3 p-6">
          <h1 className="font-display text-3xl font-bold">{project.title}</h1>
          <p className="text-muted-foreground">{project.description}</p>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="rounded-full bg-secondary px-3 py-1 font-medium text-secondary-foreground">
              {project.category}
            </span>
            <span>{project.likes} likes</span>
            <span>{project.comments} comments</span>
            {project.authorName ? (
              <Link href={`/profile/${project.authorId}`} className="text-primary hover:underline">
                by {project.authorName}
              </Link>
            ) : null}
          </div>
          <SkillPills skills={project.techStack} />
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">Comments</h2>
        {comments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No comments yet — start the conversation.</p>
        ) : (
          <ul className="space-y-3">
            {comments.map((comment) => (
              <li key={comment.id} className="rounded-xl bg-card p-4 ring-1 ring-border/50">
                <p className="text-sm font-medium">{comment.userName}</p>
                <p className="mt-1 text-sm text-muted-foreground">{comment.content}</p>
              </li>
            ))}
          </ul>
        )}
        {session ? <CommentForm projectId={project.id} /> : (
          <p className="text-sm text-muted-foreground">
            <Link href="/login" className="text-primary hover:underline">Log in</Link> to comment.
          </p>
        )}
      </section>
    </div>
  );
}
