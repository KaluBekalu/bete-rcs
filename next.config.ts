import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

// Content-Security-Policy, shipped Report-Only first (violations are logged by
// the browser, nothing is blocked) so we can watch for breakage before
// enforcing. Directives:
//   - script-src allows 'unsafe-inline': Next's App Router injects inline
//     hydration/streaming scripts and we have the no-flash theme script;
//     tightening to nonces needs middleware and is a follow-up.
//   - img-src covers self-served uploads/seed art, data/blob previews, and
//     OSM raster tiles.
//   - connect-src is 'self' today; when Sentry/PostHog land, add their
//     ingest hosts here (see the analytics PRs).
const CSP_DIRECTIVES = {
  'default-src': ["'self'"],
  'script-src': ["'self'", "'unsafe-inline'"],
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'data:', 'blob:', 'https://tile.openstreetmap.org'],
  'font-src': ["'self'", 'data:'],
  'connect-src': ["'self'"],
  'frame-ancestors': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'object-src': ["'none'"],
};

const CONTENT_SECURITY_POLICY = Object.entries(CSP_DIRECTIVES)
  .map(([directive, values]) => `${directive} ${values.join(' ')}`)
  .join('; ');

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'tile.openstreetmap.org' }],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Report-Only until we confirm nothing legit is blocked; then flip
          // the key to 'Content-Security-Policy' to enforce.
          { key: 'Content-Security-Policy-Report-Only', value: CONTENT_SECURITY_POLICY },
          // geolocation stays available to our own origin for the map's
          // locate-me button; camera/mic remain fully disabled.
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
