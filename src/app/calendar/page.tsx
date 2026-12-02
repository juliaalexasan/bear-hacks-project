import { format, parseISO } from "date-fns";
import { redirect } from "next/navigation";
import { CalendarDays, MapPin } from "lucide-react";
import { getSession } from "@/lib/auth";
import { listEvents } from "@/lib/data";

export default async function CalendarPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const events = await listEvents();

  return (
    <div className="page-shell space-y-6">
      <h1 className="font-display text-3xl font-bold">Hackathon Calendar</h1>
      <p className="text-muted-foreground">
        Upcoming campus and community events — RSVP links open in a new tab when available.
      </p>
      <div className="space-y-4">
        {events.map((event) => {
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
        })}
      </div>
    </div>
  );
}
