import { Line } from '@/components/skeletons';

// Guide (and lease fallback): title + paragraph + section cards.
export default function Loading() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-4">
      <Line className="h-6 w-36" />
      <div className="space-y-2 pt-1">
        <Line className="w-full bg-line/70" />
        <Line className="w-5/6 bg-line/70" />
        <Line className="w-2/3 bg-line/70" />
      </div>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-card border border-line bg-card" />
      ))}
    </div>
  );
}
