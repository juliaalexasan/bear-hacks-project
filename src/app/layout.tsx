import type { Metadata } from "next";
import { Outfit, Sora } from "next/font/google";
import { Navbar } from "@/components/navbar";
import { getSession, getUserById } from "@/lib/auth";
import { canModerateEvents } from "@/lib/roles";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
});

export const metadata: Metadata = {
  title: "Bear Hacks",
  description:
    "Find hackathon teammates, share project ideas, and showcase student builds.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  const me = session ? await getUserById(session.id) : null;
  const showAdmin = Boolean(me && canModerateEvents(me.role));

  return (
    <html lang="en">
      <body className={`${outfit.variable} ${sora.variable} font-sans`}>
        <Navbar
          signedIn={Boolean(session)}
          userName={session?.name}
          showAdmin={showAdmin}
        />
        <main>{children}</main>
      </body>
    </html>
  );
}
