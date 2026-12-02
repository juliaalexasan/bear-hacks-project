import { redirect } from "next/navigation";
import { BearMark } from "@/components/bear-mark";
import { GithubPanel } from "@/components/github-panel";
import { ProfileEditor } from "@/components/profile-editor";
import { ProjectCard } from "@/components/project-card";
import { SkillPills } from "@/components/skill-pills";
import { getSession, getUserById } from "@/lib/auth";
import { listProjects } from "@/lib/data";

export default async function MyProfilePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const user = await getUserById(session.id);
  if (!user) redirect("/login");

  const projects = await listProjects({ authorId: user.id, viewerId: user.id });

  return (
    <div className="page-shell space-y-6">
      <h1 className="font-display text-3xl font-bold">My Profile</h1>

      <div className="overflow-hidden rounded-2xl bg-secondary">
        <div className="flex h-28 items-center justify-center text-sm text-secondary-foreground/70">
          {user.coverUrl ? "Cover" : "[cover image]"}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <BearMark className="h-20 w-20" />
        <div>
          <h2 className="font-display text-2xl font-semibold">{user.name}</h2>
          <p className="text-muted-foreground">{user.major || "Student builder"}</p>
          <SkillPills skills={user.skills} className="mt-3" />
        </div>
      </div>

      <ProfileEditor user={user} />

      <section className="rounded-2xl bg-card p-4 ring-1 ring-border/60">
        <h3 className="font-display font-semibold">About me</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          {user.bio || "Tell the community what you like to build."}
        </p>
      </section>

      <GithubPanel username={user.githubUsername} />

      <section className="space-y-3">
        <h3 className="font-display text-xl font-semibold">Projects</h3>
        {projects.length === 0 ? (
          <p className="text-sm text-muted-foreground">No projects yet.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} signedIn compact />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
