import { Line } from '@/components/skeletons';

// Login: heading + form card.
export default function Loading() {
  return (
    <div className="mx-auto max-w-md py-8">
      <Line className="h-7 w-40" />
      <div className="space-y-2 pt-3">
        <Line className="w-4/5 bg-line/70" />
      </div>
      <div className="mt-6 space-y-3 rounded-card border border-line bg-card p-4">
        <Line className="w-20 bg-line/70" />
        <div className="h-12 animate-pulse rounded-xl bg-paper" />
        <Line className="w-28 bg-line/70" />
        <div className="h-12 animate-pulse rounded-xl bg-paper" />
        <div className="h-12 animate-pulse rounded-full bg-line/70" />
      </div>
    </div>
  );
}
