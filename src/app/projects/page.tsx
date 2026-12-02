import Link from "next/link";
import { ProjectsBrowser } from "@/components/projects-browser";
import { getSession } from "@/lib/auth";
import { listProjects } from "@/lib/data";

export default async function ProjectsPage() {
  const session = await getSession();
  const projects = await listProjects({ viewerId: session?.id });

  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Project Showcase</h1>
        {session ? (
          <Link
            href="/projects/new"
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Add project
          </Link>
        ) : null}
      </div>
      <ProjectsBrowser projects={projects} signedIn={Boolean(session)} />
    </div>
  );
}
