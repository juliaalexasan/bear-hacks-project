import Link from "next/link";
import { redirect } from "next/navigation";
import { IdeasBrowser } from "@/components/ideas-browser";
import { getSession } from "@/lib/auth";
import { listIdeas } from "@/lib/data";

export default async function IdeasPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const ideas = await listIdeas({ viewerId: session.id });

  return (
    <div className="page-shell space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Idea Board</h1>
        <Link
          href="/ideas/new"
          className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          Post idea
        </Link>
      </div>
      <IdeasBrowser ideas={ideas} signedIn />
    </div>
  );
}
