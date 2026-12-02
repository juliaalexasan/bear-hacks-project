import { format, parseISO } from "date-fns";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, MapPin } from "lucide-react";
import { EventSubmitForm } from "@/components/event-submit-form";
import { getSession, getUserById } from "@/lib/auth";
import { listEvents } from "@/lib/data";
import { canModerateEvents, canPublishEventsDirectly } from "@/lib/roles";

export default async function CalendarPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const me = await getUserById(session.id);
  if (!me) redirect("/login");

  const events = await listEvents({ status: "approved" });
  const isModerator = canModerateEvents(me.role);
  const directPublish = canPublishEventsDirectly(me.role);

  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Hackathon Calendar</h1>
          <p className="mt-2 text-muted-foreground">
            Upcoming campus and community events. Submit official links for review before they go live.
          </p>
        </div>
          <div className="flex flex-wrap items-start gap-2">
            {isModerator ? (
              <Link
                href="/admin/events"
                className="rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-secondary-foreground"
              >
                Review pending
              </Link>
            ) : null}
          <EventSubmitForm canPublishDirectly={directPublish} />
        </div>
      </div>

      <div className="space-y-4">
        {events.length === 0 ? (
          <p className="rounded-2xl bg-white/70 p-8 text-center text-muted-foreground ring-1 ring-border/50">
            No approved events yet. Submit one with an official link to get started.
          </p>
        ) : (
          events.map((event) => {
            const start = parseISO(event.startDate);
            const end = parseISO(event.endDate);
            return (
              <article
                key={event.id}
                className="animate-fade-up rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/60"
              >
                <h2 className="font-display text-xl font-semibold">{event.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{event.description}</p>
                <div className="mt-4 flex flex-wrap gap-4 text-sm text-foreground/80">
                  <span className="inline-flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-primary" />
                    {format(start, "MMM d, yyyy · h:mm a")} – {format(end, "MMM d, h:mm a")}
                  </span>
                  {event.location ? (
                    <span className="inline-flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-primary" />
                      {event.location}
                    </span>
                  ) : null}
                </div>
                {event.url ? (
                  <a
                    href={event.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-flex text-sm font-medium text-primary hover:underline"
                  >
                    Event details
                  </a>
                ) : null}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
