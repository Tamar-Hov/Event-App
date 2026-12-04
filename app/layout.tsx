import type { Metadata } from "next";
import Link from "next/link";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const body = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: "Kleist Events",
  description: "Verwaltung von Events, Dienstleistern, Buchungen und Zahlungen.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" className={`${body.variable} ${display.variable}`}>
      <body className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border bg-surface/80 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-8 px-6 py-4">
            <Link href="/" className="flex items-baseline gap-2">
              <span className="font-display text-xl font-semibold tracking-tight">
                Kleist
              </span>
              <span className="text-sm uppercase tracking-[0.2em] text-muted">
                Events
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm font-medium">
              <Link
                href="/"
                className="rounded-full bg-accent-soft px-4 py-1.5 text-accent"
                aria-current="page"
              >
                Events
              </Link>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
