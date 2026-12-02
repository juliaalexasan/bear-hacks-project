"use client";

import { format, parseISO } from "date-fns";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/api-client";
import type { HackathonEvent } from "@/lib/types";

export function PendingEventsPanel({ events }: { events: HackathonEvent[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function review(id: string, action: "approve" | "reject") {
    setBusyId(id);
    setError("");
    const res = await apiFetch(`/api/events/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    setBusyId(null);
    if (!res.ok) {
      setError(data.error || "Could not update event");
      return;
    }
    router.refresh();
  }

  if (events.length === 0) {
    return (
      <p className="rounded-2xl bg-white/70 p-8 text-center text-muted-foreground ring-1 ring-border/50">
        No pending event submissions right now.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {events.map((event) => (
        <article key={event.id} className="rounded-2xl bg-card p-5 ring-1 ring-border/60">
          <h2 className="font-display text-xl font-semibold">{event.title}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{event.description}</p>
          <p className="mt-3 text-sm">
            {format(parseISO(event.startDate), "MMM d, yyyy · h:mm a")} –{" "}
            {format(parseISO(event.endDate), "MMM d, h:mm a")}
            {event.location ? ` · ${event.location}` : ""}
          </p>
          {event.submitterName ? (
            <p className="mt-1 text-sm text-muted-foreground">Submitted by {event.submitterName}</p>
          ) : null}
          {event.url ? (
            <a
              href={event.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex text-sm font-medium text-primary hover:underline"
            >
              Review official link
            </a>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busyId === event.id}
              onClick={() => review(event.id, "approve")}
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Approve
            </button>
            <button
              type="button"
              disabled={busyId === event.id}
              onClick={() => review(event.id, "reject")}
              className="rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-secondary-foreground"
            >
              Reject
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
