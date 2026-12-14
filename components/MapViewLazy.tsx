'use client';

import dynamic from 'next/dynamic';

// Leaflet reads `window` at import time, so the map must never be
// server-rendered — load it client-only with a skeleton fallback.
export const MapViewLazy = dynamic(() => import('./MapView').then((m) => m.MapView), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-brand-50" />,
});
