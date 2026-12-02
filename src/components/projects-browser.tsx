"use client";

import { useMemo, useState } from "react";
import { FilterPills } from "@/components/filter-pills";
import { ProjectCard } from "@/components/project-card";
import type { Project } from "@/lib/types";
import { PROJECT_CATEGORIES } from "@/lib/types";
import { Input } from "@/components/ui/input";

export function ProjectsBrowser({
  projects,
  signedIn,
}: {
  projects: Project[];
  signedIn: boolean;
}) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string>("All");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesCategory = category === "All" || project.category === category;
      const haystack = `${project.title} ${project.description} ${project.techStack.join(" ")}`.toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [projects, q, category]);

  return (
    <div className="space-y-6">
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search projects..."
        className="h-12 rounded-full border-0 bg-white px-5 shadow-sm ring-1 ring-border/70"
      />
      <FilterPills options={PROJECT_CATEGORIES} value={category} onChange={setCategory} />
      {filtered.length === 0 ? (
        <p className="rounded-2xl bg-white/70 p-8 text-center text-muted-foreground ring-1 ring-border/50">
          No projects match that search. Try another keyword or category.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((project) => (
            <ProjectCard key={project.id} project={project} signedIn={signedIn} />
          ))}
        </div>
      )}
    </div>
  );
}
