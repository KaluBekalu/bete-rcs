import { ChipsRow, CardGrid, Line } from '@/components/skeletons';

// Home: filter chips + results line + card feed.
export default function Loading() {
  return (
    <div className="pb-4">
      <ChipsRow />
      <div className="py-3">
        <Line className="w-20" />
      </div>
      <CardGrid />
    </div>
  );
}
