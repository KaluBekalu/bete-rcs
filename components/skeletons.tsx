// Skeleton primitives shared by the per-route loading.tsx files.
// Each skeleton mirrors its view's real layout so nothing jumps on load.

export const Line = ({ className = 'w-24' }: { className?: string }) => (
  <div className={`h-4 animate-pulse rounded bg-line ${className}`} />
);

export const Chip = ({ className = 'w-20' }: { className?: string }) => (
  <div className={`h-8 flex-none animate-pulse rounded-full bg-line/70 ${className}`} />
);

export function ChipsRow() {
  return (
    <div className="flex gap-2 pb-1 pt-3">
      <Chip className="w-16" />
      <Chip className="w-24" />
      <Chip className="w-20" />
      <Chip className="w-24" />
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="rounded-card overflow-hidden border border-line bg-card">
      <div className="aspect-[4/3] animate-pulse bg-brand-50" />
      <div className="space-y-2 p-3">
        <Line className="h-5 w-28" />
        <Line className="w-40 bg-line/70" />
        <Line className="h-3 w-16 bg-line/50" />
      </div>
    </div>
  );
}

export function CardGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}

export function RowCard() {
  return (
    <div className="rounded-card flex items-center gap-3 border border-line bg-card p-2.5">
      <div className="h-16 w-20 flex-none animate-pulse rounded-lg bg-brand-50" />
      <div className="min-w-0 flex-1 space-y-2">
        <Line className="h-5 w-28" />
        <Line className="w-36 bg-line/70" />
      </div>
    </div>
  );
}

export function IdentityCard() {
  return (
    <div className="rounded-card flex items-center gap-4 border border-line bg-card p-4">
      <div className="h-14 w-14 flex-none animate-pulse rounded-full bg-brand-50" />
      <div className="space-y-2">
        <Line className="h-5 w-36" />
        <Line className="w-44 bg-line/70" />
      </div>
    </div>
  );
}
