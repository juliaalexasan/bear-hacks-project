"use client";

import { apiFetch } from "@/lib/api-client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { User } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export function ProfileEditor({ user }: { user: User }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: user.name,
    major: user.major,
    bio: user.bio,
    githubUsername: user.githubUsername,
    skills: user.skills.join(", "),
  });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await apiFetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        major: form.major,
        bio: form.bio,
        githubUsername: form.githubUsername,
        skills: form.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not save profile");
      return;
    }
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground"
      >
        Edit Profile
      </button>
    );
  }

  return (
    <form onSubmit={save} className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-border">
      <div className="space-y-1">
        <Label htmlFor="name">Name</Label>
        <Input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="major">Major / description</Label>
        <Input id="major" value={form.major} onChange={(e) => setForm({ ...form, major: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="bio">About me</Label>
        <Textarea id="bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="github">GitHub username</Label>
        <Input
          id="github"
          value={form.githubUsername}
          onChange={(e) => setForm({ ...form, githubUsername: e.target.value })}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="skills">Skills (comma separated)</Label>
        <Input id="skills" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-secondary-foreground"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
