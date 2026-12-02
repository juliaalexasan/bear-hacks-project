"use client";

import { apiFetch } from "@/lib/api-client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PASSWORD_HINT, validatePassword } from "@/lib/password";

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    major: "",
    githubUsername: "",
    inviteCode: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");

    const passwordError = validatePassword(form.password);
    if (passwordError) {
      setError(passwordError);
      setBusy(false);
      return;
    }

    const res = await apiFetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        inviteCode: form.inviteCode.trim() || undefined,
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Signup failed");
      return;
    }
    router.push("/home");
    router.refresh();
  }

  return (
    <div className="page-shell max-w-md">
      <h1 className="font-display text-3xl font-bold">Join Bear Hacks</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Create a profile to find teammates, post ideas, and showcase projects.
      </p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4 rounded-2xl bg-card p-6 shadow-sm ring-1 ring-border/60">
        {(
          [
            ["name", "Name", "text"],
            ["email", "Email", "email"],
            ["password", "Password", "password"],
            ["major", "Major / description", "text"],
            ["githubUsername", "GitHub username", "text"],
          ] as const
        ).map(([key, label, type]) => (
          <div key={key} className="space-y-1">
            <Label htmlFor={key}>{label}</Label>
            <Input
              id={key}
              type={type}
              value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              required={key === "name" || key === "email" || key === "password"}
              minLength={key === "password" ? 10 : undefined}
              autoComplete={key === "password" ? "new-password" : undefined}
            />
            {key === "password" ? (
              <p className="text-xs text-muted-foreground">{PASSWORD_HINT}</p>
            ) : null}
          </div>
        ))}
        <div className="space-y-1">
          <Label htmlFor="inviteCode">Admin invite code (optional)</Label>
          <Input
            id="inviteCode"
            type="password"
            value={form.inviteCode}
            onChange={(e) => setForm({ ...form, inviteCode: e.target.value })}
            autoComplete="off"
          />
          <p className="text-xs text-muted-foreground">
            Reserved admin emails can only register with a valid invite code.
          </p>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground"
        >
          Sign up
        </button>
      </form>
      <p className="mt-4 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
