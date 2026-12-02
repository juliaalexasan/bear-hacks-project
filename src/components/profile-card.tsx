"use client";

import { apiFetch } from "@/lib/api-client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { User } from "@/lib/types";
import { SkillPills } from "@/components/skill-pills";
import { BearMark } from "@/components/bear-mark";

export function ProfileCard({ user, signedIn }: { user: User; signedIn: boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function connect() {
    if (!signedIn) return router.push("/login");
    setBusy(true);
    const res = await apiFetch("/api/connections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toUserId: user.id }),
    });
    const data = await res.json();
    if (res.ok) setStatus(data.status ?? "pending");
    setBusy(false);
  }

  return (
    <article className="animate-fade-up rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border/60">
      <div className="mb-4 flex items-center gap-4">
        <BearMark className="h-14 w-14 shrink-0" />
        <div>
          <Link href={`/profile/${user.id}`} className="font-display text-lg font-semibold hover:underline">
            {user.name}
          </Link>
          <p className="text-sm text-muted-foreground">{user.major || "Student builder"}</p>
        </div>
      </div>
      <SkillPills skills={user.skills.slice(0, 4)} className="mb-4" />
      <button
        type="button"
        onClick={connect}
        disabled={busy || status === "pending" || status === "accepted"}
        className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-70"
      >
        {status === "accepted" ? "Connected" : status === "pending" ? "Request sent" : "Connect"}
      </button>
    </article>
  );
}
