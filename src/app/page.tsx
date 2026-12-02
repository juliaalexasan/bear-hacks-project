import Link from "next/link";
import { redirect } from "next/navigation";
import { BearMark } from "@/components/bear-mark";
import { ProjectCard } from "@/components/project-card";
import { getSession } from "@/lib/auth";
import { listProjects } from "@/lib/data";

export default async function LandingPage() {
  const session = await getSession();
  if (session) redirect("/home");

  const featured = await listProjects({ featured: true, viewerId: null });

  return (
    <div className="page-shell space-y-10">
      <section className="hero-panel animate-fade-up">
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Build something amazing together
        </h1>
        <div className="mx-auto my-8 flex justify-center">
          <BearMark className="h-28 w-28 animate-float" />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/signup"
            className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90"
          >
            Get Started
          </Link>
          <Link
            href="/explore"
            className="rounded-full border border-primary/30 bg-white px-6 py-2.5 text-sm font-semibold text-foreground transition hover:bg-secondary"
          >
            Explore Projects
          </Link>
        </div>
      </section>

      <section className="animate-fade-up space-y-4" style={{ animationDelay: "120ms" }}>
        <h2 className="font-display text-2xl font-semibold">Featured Student Projects</h2>
        {featured.length === 0 ? (
          <p className="text-muted-foreground">No featured projects yet — be the first to showcase yours.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {featured.slice(0, 2).map((project) => (
              <ProjectCard key={project.id} project={project} signedIn={false} showTech />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
