"use client";

import { useMemo, useState } from "react";
import { FilterPills } from "@/components/filter-pills";
import { IdeaCard } from "@/components/idea-card";
import type { Idea } from "@/lib/types";
import { PROJECT_CATEGORIES } from "@/lib/types";
import { Input } from "@/components/ui/input";

export function IdeasBrowser({ ideas, signedIn }: { ideas: Idea[]; signedIn: boolean }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("All");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return ideas.filter((idea) => {
      const matchesCategory = category === "All" || idea.category === category;
      const haystack = `${idea.title} ${idea.description}`.toLowerCase();
      return matchesCategory && (!query || haystack.includes(query));
    });
  }, [ideas, q, category]);

  return (
    <div className="space-y-6">
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search ideas..."
        className="h-12 rounded-full border-0 bg-white px-5 shadow-sm ring-1 ring-border/70"
      />
      <FilterPills options={PROJECT_CATEGORIES} value={category} onChange={setCategory} />
      {filtered.length === 0 ? (
        <p className="rounded-2xl bg-white/70 p-8 text-center text-muted-foreground ring-1 ring-border/50">
          No ideas yet for that filter. Share one of your own!
        </p>
      ) : (
        <div className="space-y-4">
          {filtered.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} signedIn={signedIn} />
          ))}
        </div>
      )}
    </div>
  );
}
