import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-3 p-8 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">Nicht gefunden</h1>
      <p className="text-foreground/70">Diese Seite gibt es nicht (mehr).</p>
      <Link className="text-accent underline underline-offset-4" href="/">
        Zurück zur Startseite
      </Link>
    </main>
  );
}
