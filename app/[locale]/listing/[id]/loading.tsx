import { Line } from '@/components/skeletons';

// Listing detail: gallery, price block, advance box, amenities, contact bar.
export default function Loading() {
  return (
    <div className="-mx-4 pb-20">
      <div className="aspect-[4/3] w-full animate-pulse bg-brand-50" />
      <div className="space-y-4 px-4 pt-4">
        <div className="space-y-2.5">
          <Line className="h-7 w-40" />
          <Line className="w-52 bg-line/70" />
          <Line className="h-3 w-32 bg-line/50" />
        </div>
        <div className="h-16 animate-pulse rounded-card bg-brand-50" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Line key={i} className="w-28 bg-line/70" />
          ))}
        </div>
        <div className="h-20 animate-pulse rounded-card border border-line bg-card" />
      </div>
      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-card px-4 py-2.5">
        <div className="flex gap-2">
          <div className="h-12 flex-1 animate-pulse rounded-full bg-line/70" />
          <div className="h-12 flex-1 animate-pulse rounded-full bg-line/40" />
          <div className="h-12 w-12 animate-pulse rounded-full bg-line/40" />
        </div>
      </div>
    </div>
  );
}
