import { Chip, Line, RowCard } from '@/components/skeletons';

// Post wizard: stepper + live preview card + option chips.
export default function Loading() {
  return (
    <div className="mx-auto max-w-md py-4">
      <Line className="h-6 w-36" />
      <div className="flex gap-1.5 pt-5">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-1.5 flex-1 animate-pulse rounded-full bg-line" />
        ))}
      </div>
      <div className="pt-4">
        <RowCard />
      </div>
      <div className="flex flex-wrap gap-2 pt-6">
        {Array.from({ length: 6 }, (_, i) => (
          <Chip key={i} className="w-24" />
        ))}
      </div>
      <div className="flex gap-2 pt-4">
        <Chip className="w-12" />
        <Chip className="w-12" />
        <Chip className="w-12" />
      </div>
    </div>
  );
}
