'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { ListingCardData } from '@/lib/listings';
import { ListingCard } from './ListingCard';
import { CardSkeleton } from './skeletons';

const PAGE_SIZE = 12;

// Loads a small first page server-side, then pulls more as the sentinel
// scrolls into view — keeps first paint tiny on slow connections.
export function ListingFeed({
  initial,
  total,
}: {
  initial: ListingCardData[];
  total: number;
}) {
  // The parent passes a filter-derived `key`, so filter changes remount the
  // feed with fresh initial items — no reset logic needed here.
  const searchParams = useSearchParams();
  const [items, setItems] = useState(initial);
  const [loading, setLoading] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ count: initial.length, loading: false });

  const hasMore = items.length < total;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) return;
    const observer = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting || stateRef.current.loading) return;
        stateRef.current.loading = true;
        setLoading(true);
        try {
          const qs = new URLSearchParams(searchParams);
          qs.set('skip', String(stateRef.current.count));
          qs.set('take', String(PAGE_SIZE));
          const res = await fetch(`/api/listings?${qs.toString()}`);
          if (res.ok) {
            const data: { listings: ListingCardData[] } = await res.json();
            setItems((prev) => {
              const seen = new Set(prev.map((p) => p.id));
              const fresh = data.listings.filter((l) => !seen.has(l.id));
              stateRef.current.count = prev.length + fresh.length;
              return [...prev, ...fresh];
            });
          }
        } finally {
          stateRef.current.loading = false;
          setLoading(false);
        }
      },
      { rootMargin: '600px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, searchParams]);

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((l, i) => (
          <ListingCard key={l.id} listing={l} eager={i < 2} />
        ))}
        {loading && (
          <>
            <CardSkeleton />
            <CardSkeleton />
          </>
        )}
      </div>
      {hasMore && <div ref={sentinelRef} className="h-1" />}
    </>
  );
}
