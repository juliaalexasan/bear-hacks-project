import Link from "next/link";
import { redirect } from "next/navigation";
import { PendingEventsPanel } from "@/components/pending-events-panel";
import { getSession, getUserById } from "@/lib/auth";
import { listEvents } from "@/lib/data";
import { canModerateEvents } from "@/lib/roles";

export default async function AdminEventsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const me = await getUserById(session.id);
  if (!me || !canModerateEvents(me.role)) redirect("/calendar");

  const pending = await listEvents({ status: "pending" });

  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Pending events</h1>
          <p className="mt-2 text-muted-foreground">
            Review official links, then approve or reject student submissions.
          </p>
        </div>
        <Link href="/calendar" className="text-sm font-medium text-primary hover:underline">
          Back to calendar
        </Link>
      </div>
      <PendingEventsPanel events={pending} />
    </div>
  );
}
