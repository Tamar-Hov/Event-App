export default function Loading() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center justify-center p-8">
      <p className="text-foreground/60" role="status" aria-live="polite">
        Lädt …
      </p>
    </main>
  );
}
