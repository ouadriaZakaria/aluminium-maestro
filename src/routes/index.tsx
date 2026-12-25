import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-3xl font-semibold">Aluminium Maestro</h1>
      <p className="max-w-md text-muted-foreground">
        Work in progress. The database schema is in place and the interface is under construction.
      </p>
    </main>
  );
}
