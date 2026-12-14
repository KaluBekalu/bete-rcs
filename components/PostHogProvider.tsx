'use client';

import { useEffect } from 'react';
import posthog from 'posthog-js';
import { scrubProperties } from '@/lib/posthog-scrub';

// Product analytics, dormant until NEXT_PUBLIC_POSTHOG_KEY is set at build
// time. When off it initializes nothing and makes no network calls.
export function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!key || posthog.__loaded) return;
    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? 'https://us.i.posthog.com',
      // Don't record IPs or autocapture raw inputs; we send explicit events.
      autocapture: false,
      // Strip secrets/identity from every event's URL fields before it leaves
      // the browser (OAuth codes, Telegram payloads, redirect targets).
      sanitize_properties: (props) => scrubProperties({ ...props }),
      person_profiles: 'identified_only',
    });
  }, []);

  return <>{children}</>;
}
