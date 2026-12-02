import Link from "next/link";
import { redirect } from "next/navigation";
import { ProjectCard } from "@/components/project-card";
import { getSession } from "@/lib/auth";
import { listProjects } from "@/lib/data";

export default async function HomePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const featured = await listProjects({ featured: true, viewerId: session.id });

  return (
    <div className="page-shell space-y-10">
      <section className="hero-panel animate-fade-up">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Find your next team
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
          Meet other students and start building together
        </p>
        <div className="mt-8">
          <Link
            href="/team-finder"
            className="inline-flex rounded-full bg-primary px-10 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
          >
            Find teammates
          </Link>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold">Featured Projects</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {featured.slice(0, 2).map((project) => (
            <ProjectCard key={project.id} project={project} signedIn showTech />
          ))}
        </div>
      </section>
    </div>
  );
}
