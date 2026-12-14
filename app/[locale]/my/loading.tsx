import { Line, RowCard } from '@/components/skeletons';

// My listings: title + listing rows with action buttons.
export default function Loading() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-4">
      <Line className="h-6 w-32" />
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="space-y-2.5">
          <RowCard />
        </div>
      ))}
    </div>
  );
}
