"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-3 p-8 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">Da ist etwas schiefgelaufen</h1>
      <p className="text-foreground/70">Bitte versuche es noch einmal.</p>
      <button
        className="rounded-lg bg-accent px-4 py-2 font-medium text-background"
        onClick={() => reset()}
      >
        Erneut versuchen
      </button>
    </main>
  );
}
