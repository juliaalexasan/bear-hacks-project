"use client";

import { apiFetch } from "@/lib/api-client";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Project } from "@/lib/types";
import { SkillPills } from "@/components/skill-pills";
import { cn } from "@/lib/utils";

export function ProjectCard({
  project,
  signedIn,
  compact = false,
  showTech = false,
}: {
  project: Project;
  signedIn: boolean;
  compact?: boolean;
  showTech?: boolean;
}) {
  const router = useRouter();
  const [bookmarked, setBookmarked] = useState(Boolean(project.bookmarked));
  const [likes, setLikes] = useState(project.likes);
  const [liked, setLiked] = useState(Boolean(project.liked));
  const [busy, setBusy] = useState(false);

  async function toggleBookmark() {
    if (!signedIn || busy) {
      if (!signedIn) router.push("/login");
      return;
    }
    setBusy(true);
    const res = await apiFetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: project.id }),
    });
    const data = await res.json();
    if (res.ok) setBookmarked(Boolean(data.bookmarked));
    setBusy(false);
  }

  async function toggleLike() {
    if (!signedIn || busy) {
      if (!signedIn) router.push("/login");
      return;
    }
    setBusy(true);
    const res = await apiFetch("/api/likes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId: project.id }),
    });
    const data = await res.json();
    if (res.ok) {
      setLiked(Boolean(data.liked));
      setLikes((n) => n + (data.liked ? 1 : -1));
    }
    setBusy(false);
  }

  return (
    <article className="animate-soft-pop overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-border/60 transition hover:-translate-y-0.5 hover:shadow-md">
      <Link href={`/projects/${project.id}`} className="block">
        <div
          className={cn(
            "bg-gradient-to-br from-muted to-secondary/70",
            compact ? "h-28" : "h-36",
          )}
        />
        <div className="space-y-2 p-4">
          <h3 className="font-display text-base font-semibold">{project.title}</h3>
          <p className="line-clamp-2 text-sm text-muted-foreground">{project.description}</p>
          {showTech ? (
            <SkillPills skills={project.techStack} />
          ) : (
            <span className="inline-flex rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
              {project.category}
            </span>
          )}
        </div>
      </Link>
      {!showTech ? (
        <div className="flex items-center justify-between px-4 pb-4 text-sm text-muted-foreground">
          <button type="button" onClick={toggleLike} className={cn("hover:text-foreground", liked && "text-primary")}>
            {likes} Likes
          </button>
          <button
            type="button"
            onClick={toggleBookmark}
            aria-label="Bookmark project"
            className={cn("rounded-md p-1 hover:bg-muted", bookmarked && "text-primary")}
          >
            <Bookmark className={cn("h-4 w-4", bookmarked && "fill-current")} />
          </button>
        </div>
      ) : null}
    </article>
  );
}
