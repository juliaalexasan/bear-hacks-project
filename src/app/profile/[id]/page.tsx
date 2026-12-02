import Link from "next/link";
import { notFound } from "next/navigation";
import { BearMark } from "@/components/bear-mark";
import { GithubPanel } from "@/components/github-panel";
import { ProjectCard } from "@/components/project-card";
import { SkillPills } from "@/components/skill-pills";
import { getSession, getUserById } from "@/lib/auth";
import { getConnectionStatus, listProjects } from "@/lib/data";
import { ConnectButton } from "@/components/connect-button";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  const user = await getUserById(id);
  if (!user) notFound();

  if (session?.id === user.id) {
    return (
      <div className="page-shell">
        <Link href="/profile" className="text-primary hover:underline">
          Go to My Profile
        </Link>
      </div>
    );
  }

  const projects = await listProjects({ authorId: user.id, viewerId: session?.id });
  const connectionStatus = session ? await getConnectionStatus(session.id, user.id) : null;

  return (
    <div className="page-shell space-y-6">
      <h1 className="font-display text-3xl font-bold">{user.name}</h1>
      <div className="overflow-hidden rounded-2xl bg-secondary">
        <div className="flex h-28 items-center justify-center text-sm text-secondary-foreground/70">
          [cover image]
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <BearMark className="h-20 w-20" />
        <div>
          <p className="text-muted-foreground">{user.major || "Student builder"}</p>
          <SkillPills skills={user.skills} className="mt-3" />
        </div>
      </div>
      {session ? <ConnectButton toUserId={user.id} initialStatus={connectionStatus} /> : null}
      <section className="rounded-2xl bg-card p-4 ring-1 ring-border/60">
        <h3 className="font-display font-semibold">About me</h3>
        <p className="mt-2 text-sm text-muted-foreground">{user.bio || "No bio yet."}</p>
      </section>
      <GithubPanel username={user.githubUsername} />
      <section className="space-y-3">
        <h3 className="font-display text-xl font-semibold">Projects</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} signedIn={Boolean(session)} compact />
          ))}
        </div>
      </section>
    </div>
  );
}
