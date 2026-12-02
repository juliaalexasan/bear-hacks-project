"use client";

import { useMemo, useState } from "react";
import { FilterPills } from "@/components/filter-pills";
import { ProfileCard } from "@/components/profile-card";
import type { User } from "@/lib/types";
import { SKILL_FILTERS } from "@/lib/types";
import { Input } from "@/components/ui/input";

export function TeamBrowser({ users, signedIn }: { users: User[]; signedIn: boolean }) {
  const [q, setQ] = useState("");
  const [skill, setSkill] = useState("All");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return users.filter((user) => {
      const matchesSkill = skill === "All" || user.skills.includes(skill);
      const haystack = `${user.name} ${user.major} ${user.bio} ${user.skills.join(" ")}`.toLowerCase();
      return matchesSkill && (!query || haystack.includes(query));
    });
  }, [users, q, skill]);

  return (
    <div className="space-y-6">
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search by name or skill..."
        className="h-12 rounded-full border-0 bg-white px-5 shadow-sm ring-1 ring-border/70"
      />
      <FilterPills
        label="Filter by skill"
        options={SKILL_FILTERS}
        value={skill}
        onChange={setSkill}
      />
      <div>
        <h2 className="mb-4 font-display text-xl font-semibold">Profiles you might like</h2>
        {filtered.length === 0 ? (
          <p className="rounded-2xl bg-white/70 p-8 text-center text-muted-foreground ring-1 ring-border/50">
            No teammates match those filters yet.
          </p>
        ) : (
          <div className="space-y-4">
            {filtered.map((user) => (
              <ProfileCard key={user.id} user={user} signedIn={signedIn} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
