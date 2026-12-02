import { ProjectCard } from "@/components/project-card";
import { getSession } from "@/lib/auth";
import { listProjects } from "@/lib/data";

export default async function ExplorePage() {
  const session = await getSession();
  const projects = await listProjects({ viewerId: session?.id });

  return (
    <div className="page-shell space-y-6">
      <h1 className="font-display text-3xl font-bold">Explore</h1>
      <p className="max-w-2xl text-muted-foreground">
        Browse student builds across campus — filter deeper on the Projects page, or jump into Team Finder when you are ready to collaborate.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} signedIn={Boolean(session)} showTech />
        ))}
      </div>
    </div>
  );
}
