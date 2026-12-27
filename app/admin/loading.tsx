export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-background text-foreground p-6 sm:p-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2.5">
            <div className="h-7 w-44 animate-pulse rounded-lg bg-muted" />
            <div className="h-4 w-72 max-w-full animate-pulse rounded-md bg-muted/70" />
          </div>
          <div className="h-10 w-32 animate-pulse rounded-xl bg-muted" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-2xl border border-border bg-card"
            />
          ))}
        </div>

        <div className="h-80 w-full animate-pulse rounded-2xl border border-border bg-card" />
      </div>
    </div>
  );
}
