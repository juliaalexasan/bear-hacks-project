import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="page-shell max-w-3xl space-y-6">
      <h1 className="font-display text-3xl font-bold">About Bear Hacks</h1>
      <p className="text-muted-foreground leading-relaxed">
        Bear Hacks helps students connect with peers who care about technology, programming, and shipping projects.
        Find hackathon teammates, gather inspiration on the Idea Board, collaborate in the open, and showcase what you have already built.
      </p>
      <p className="text-muted-foreground leading-relaxed">
        Share your work, leave feedback, learn from others, and keep an eye on upcoming hackathons with the community calendar.
      </p>
      <Link
        href="/signup"
        className="inline-flex rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
      >
        Join the community
      </Link>
    </div>
  );
}
