import { CardGrid, IdentityCard } from '@/components/skeletons';

// Public poster profile: header card + their listings.
export default function Loading() {
  return (
    <div className="py-4">
      <div className="mx-auto max-w-md">
        <IdentityCard />
      </div>
      <div className="pt-5">
        <CardGrid count={4} />
      </div>
    </div>
  );
}
