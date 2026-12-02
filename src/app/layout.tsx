import type { Metadata } from "next";
import { Outfit, Sora } from "next/font/google";
import { Navbar } from "@/components/navbar";
import { getSession } from "@/lib/auth";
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

  return (
    <html lang="en">
      <body className={`${outfit.variable} ${sora.variable} font-sans`}>
        <Navbar signedIn={Boolean(session)} userName={session?.name} />
        <main>{children}</main>
      </body>
    </html>
  );
}
