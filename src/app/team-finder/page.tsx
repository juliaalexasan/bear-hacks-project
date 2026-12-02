import { redirect } from "next/navigation";
import { TeamBrowser } from "@/components/team-browser";
import { getSession } from "@/lib/auth";
import { listUsers } from "@/lib/data";

export default async function TeamFinderPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const users = await listUsers({ excludeId: session.id });

  return (
    <div className="page-shell space-y-6">
      <h1 className="font-display text-3xl font-bold">Find your teammates</h1>
      <TeamBrowser users={users} signedIn />
    </div>
  );
}
