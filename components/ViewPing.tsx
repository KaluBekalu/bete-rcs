'use client';

import { useEffect } from 'react';

// Counts a real client visit (not prefetches) once per mount.
export function ViewPing({ listingId }: { listingId: string }) {
  useEffect(() => {
    navigator.sendBeacon(`/api/listings/${listingId}/ping?kind=view`);
  }, [listingId]);
  return null;
}
