"use client";

import { apiFetch } from "@/lib/api-client";
import { Bookmark } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Idea } from "@/lib/types";
import { cn } from "@/lib/utils";

export function IdeaCard({ idea, signedIn }: { idea: Idea; signedIn: boolean }) {
  const router = useRouter();
  const [bookmarked, setBookmarked] = useState(Boolean(idea.bookmarked));
  const [likes, setLikes] = useState(idea.likes);
  const [liked, setLiked] = useState(Boolean(idea.liked));
  const [comments, setComments] = useState(idea.comments);
  const [comment, setComment] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function toggleBookmark() {
    if (!signedIn) return router.push("/login");
    setBusy(true);
    const res = await apiFetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ideaId: idea.id }),
    });
    const data = await res.json();
    if (res.ok) setBookmarked(Boolean(data.bookmarked));
    setBusy(false);
  }

  async function toggleLike() {
    if (!signedIn) return router.push("/login");
    setBusy(true);
    const res = await apiFetch("/api/likes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ideaId: idea.id }),
    });
    const data = await res.json();
    if (res.ok) {
      setLiked(Boolean(data.liked));
      setLikes((n) => n + (data.liked ? 1 : -1));
    }
    setBusy(false);
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!signedIn) return router.push("/login");
    if (!comment.trim() || busy) return;
    setBusy(true);
    const res = await apiFetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ideaId: idea.id, content: comment }),
    });
    if (res.ok) {
      setComment("");
      setComments((n) => n + 1);
      setOpen(true);
    }
    setBusy(false);
  }

  return (
    <article className="animate-fade-up rounded-2xl bg-card p-4 shadow-sm ring-1 ring-border/60">
      <div className="mb-3 flex items-start justify-between gap-3">
        <h3 className="font-display text-lg font-semibold">{idea.title}</h3>
        <button
          type="button"
          onClick={toggleBookmark}
          disabled={busy}
          className={cn("rounded-md p-1 text-muted-foreground hover:bg-muted", bookmarked && "text-primary")}
          aria-label="Bookmark idea"
        >
          <Bookmark className={cn("h-4 w-4", bookmarked && "fill-current")} />
        </button>
      </div>
      <div className="mb-3 h-36 rounded-xl bg-gradient-to-br from-muted to-secondary/60" />
      <p className="mb-3 text-sm text-muted-foreground">{idea.description}</p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
          {idea.category}
        </span>
        <div className="flex gap-4 text-sm text-muted-foreground">
          <button type="button" onClick={toggleLike} className={cn(liked && "text-primary")}>
            {likes} Likes
          </button>
          <button type="button" onClick={() => setOpen((v) => !v)}>
            {comments} Comments
          </button>
        </div>
      </div>
      {open ? (
        <form onSubmit={submitComment} className="mt-4 space-y-2 border-t border-border pt-3">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share feedback or ask to collaborate..."
            className="min-h-20 w-full rounded-xl border border-border bg-white px-3 py-2 text-sm outline-none ring-primary focus:ring-2"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Post comment
          </button>
        </form>
      ) : null}
    </article>
  );
}
