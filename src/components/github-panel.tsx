"use client";

import { useEffect, useState } from "react";

type GithubProfile = {
  login: string;
  name: string | null;
  bio: string | null;
  publicRepos: number | null;
  followers: number | null;
  htmlUrl: string;
  avatarUrl: string;
  sample?: boolean;
};

export function GithubPanel({ username }: { username: string }) {
  const [profile, setProfile] = useState<GithubProfile | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    (async () => {
      const res = await fetch(`/api/github/${encodeURIComponent(username)}`);
      const data = await res.json();
      if (cancelled) return;
      if (!res.ok) {
        setError(data.error || "Could not load GitHub");
        return;
      }
      setProfile(data.profile);
    })();
    return () => {
      cancelled = true;
    };
  }, [username]);

  if (!username) {
    return (
      <div className="rounded-2xl bg-card p-4 ring-1 ring-border/60">
        <h3 className="font-display font-semibold">GitHub Profile</h3>
        <p className="mt-2 text-sm text-muted-foreground">Add a GitHub username in Edit Profile.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-border/60">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-semibold">GitHub Profile</h3>
          <p className="text-sm text-muted-foreground">@{username}</p>
        </div>
        <a
          href={`https://github.com/${username}`}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-primary hover:underline"
        >
          View GitHub
        </a>
      </div>
      {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
      {profile ? (
        <div className="mt-3 space-y-1 text-sm text-muted-foreground">
          {profile.bio ? <p>{profile.bio}</p> : null}
          <p>
            {profile.publicRepos ?? "—"} public repos · {profile.followers ?? "—"} followers
            {profile.sample ? " · sample fallback" : ""}
          </p>
        </div>
      ) : !error ? (
        <p className="mt-3 text-sm text-muted-foreground">Loading GitHub…</p>
      ) : null}
    </div>
  );
}
