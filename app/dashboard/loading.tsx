export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="h-16 border-b border-border bg-background/85" />
      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="space-y-3">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-muted" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded-md bg-muted/70" />
        </div>

        <div className="mt-8 h-36 w-full animate-pulse rounded-2xl border border-border bg-card" />

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-border bg-card"
            >
              <div className="aspect-[16/9] w-full animate-pulse bg-muted" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-3/4 animate-pulse rounded-md bg-muted" />
                <div className="h-2 w-full animate-pulse rounded-full bg-muted" />
                <div className="h-9 w-full animate-pulse rounded-xl bg-muted/80" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
