import { IdentityCard, Line } from '@/components/skeletons';

// Profile: identity card + quick links + edit form.
export default function Loading() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-4">
      <Line className="h-6 w-24" />
      <IdentityCard />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-16 animate-pulse rounded-card border border-line bg-card" />
        <div className="h-16 animate-pulse rounded-card border border-line bg-card" />
      </div>
      <div className="space-y-3 rounded-card border border-line bg-card p-4">
        <Line className="w-20 bg-line/70" />
        <div className="h-12 animate-pulse rounded-xl bg-paper" />
        <Line className="w-28 bg-line/70" />
        <div className="h-12 animate-pulse rounded-xl bg-paper" />
        <div className="h-12 animate-pulse rounded-full bg-line/70" />
      </div>
    </div>
  );
}
