// Query params that can carry secrets or identity and must never reach an
// analytics backend: OAuth codes/state, the Telegram login payload, and our
// own post-login `next` redirect (which itself may embed a return URL).
const SENSITIVE_PARAMS = [
  'code',
  'state',
  'token',
  'hash',
  'auth_date',
  'tgAuthResult',
  'verifier',
  'next',
];

// Replace sensitive query-param values with "redacted", preserving the rest of
// the URL. Returns the input unchanged if it can't be parsed.
export function scrubUrl(url: string): string {
  try {
    const u = new URL(url);
    let touched = false;
    for (const key of SENSITIVE_PARAMS) {
      if (u.searchParams.has(key)) {
        u.searchParams.set(key, 'redacted');
        touched = true;
      }
    }
    return touched ? u.toString() : url;
  } catch {
    return url;
  }
}

// Scrub the URL-bearing fields on a PostHog event's properties in place.
export function scrubProperties<T extends Record<string, unknown>>(props: T): T {
  for (const key of ['$current_url', '$referrer', '$pathname']) {
    const v = props[key];
    if (typeof v === 'string') (props as Record<string, unknown>)[key] = scrubUrl(v);
  }
  return props;
}
