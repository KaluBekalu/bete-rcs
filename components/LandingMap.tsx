'use client';

import { useEffect, useRef, useState } from 'react';
import { MapViewLazy } from './MapViewLazy';
import type { MapListing } from './MapView';

// Swaps the static tile placeholder for the real interactive map only when
// the teaser scrolls into view — the landing pays no Leaflet cost up front.
export function LandingMap({
  listings,
  placeholder,
}: {
  listings: MapListing[];
  placeholder: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setLive(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="h-full">
      {live ? <MapViewLazy listings={listings} embedded /> : placeholder}
    </div>
  );
}
