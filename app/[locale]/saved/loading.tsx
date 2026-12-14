import { Line, RowCard } from '@/components/skeletons';

// Saved: title + saved-homes rows + saved-searches rows.
export default function Loading() {
  return (
    <div className="mx-auto max-w-md space-y-6 py-4">
      <Line className="h-6 w-24" />
      <section className="space-y-3">
        <Line className="h-3 w-28 bg-line/70" />
        <RowCard />
        <RowCard />
      </section>
      <section className="space-y-3">
        <Line className="h-3 w-32 bg-line/70" />
        <div className="h-12 animate-pulse rounded-card border border-line bg-card" />
      </section>
    </div>
  );
}
