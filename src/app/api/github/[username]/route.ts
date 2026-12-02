import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { rateLimitKey } from "@/lib/rate-limit";
import { logServerError } from "@/lib/secrets";

type GithubUser = {
  login: string;
  name: string | null;
  bio: string | null;
  public_repos: number;
  followers: number;
  html_url: string;
  avatar_url: string;
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ username: string }> },
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  // Bound to the signed-in user id so limits cannot be rotated via spoofed IPs.
  const limited = await rateLimitKey(`github-lookup:user:${session.id}`, 20, 60_000);
  if (limited) return limited;

  const { username } = await context.params;
  const clean = username.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 39);
  if (!clean) {
    return NextResponse.json({ error: "Invalid username" }, { status: 400 });
  }

  try {
    const headers: HeadersInit = {
      Accept: "application/vnd.github+json",
      "User-Agent": "BearHacks",
    };
    const token = process.env.GITHUB_TOKEN?.trim();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`https://api.github.com/users/${clean}`, {
      headers,
      next: { revalidate: 300 },
    });

    if (res.status === 404) {
      return NextResponse.json({ error: "GitHub user not found" }, { status: 404 });
    }

    if (!res.ok) {
      return NextResponse.json({
        profile: {
          login: clean,
          name: clean,
          bio: "GitHub profile preview unavailable right now.",
          publicRepos: null,
          followers: null,
          htmlUrl: `https://github.com/${clean}`,
          avatarUrl: "",
          sample: true,
        },
      });
    }

    const data = (await res.json()) as GithubUser;
    return NextResponse.json({
      profile: {
        login: data.login,
        name: data.name,
        bio: data.bio,
        publicRepos: data.public_repos,
        followers: data.followers,
        htmlUrl: data.html_url,
        avatarUrl: data.avatar_url,
        sample: false,
      },
    });
  } catch (error) {
    logServerError("github lookup failed", error);
    return NextResponse.json({ error: "GitHub lookup failed" }, { status: 500 });
  }
}
