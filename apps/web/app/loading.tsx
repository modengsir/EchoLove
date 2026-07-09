export default function Loading() {
  return (
    <main className="min-h-screen bg-cream px-6 py-10 text-coffee">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="h-8 w-44 animate-pulse rounded-full bg-[#FFE1D4]" />
        <div className="h-16 w-full max-w-2xl animate-pulse rounded-2xl bg-white" />
        <div className="grid gap-4 md:grid-cols-3">
          <div className="h-40 animate-pulse rounded-2xl bg-white" />
          <div className="h-40 animate-pulse rounded-2xl bg-white" />
          <div className="h-40 animate-pulse rounded-2xl bg-white" />
        </div>
      </div>
    </main>
  );
}
