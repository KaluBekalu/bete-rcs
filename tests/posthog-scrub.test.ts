import { describe, expect, it } from 'vitest';
import { scrubUrl, scrubProperties } from '@/lib/posthog-scrub';

describe('scrubUrl', () => {
  it('redacts OAuth code/state', () => {
    const out = scrubUrl('https://bete-et.fly.dev/api/auth/google/callback?code=secret&state=xyz');
    expect(out).not.toContain('secret');
    expect(out).not.toContain('xyz');
    expect(out).toContain('code=redacted');
    expect(out).toContain('state=redacted');
  });

  it('redacts the Telegram login payload and the next redirect', () => {
    const out = scrubUrl('https://bete-et.fly.dev/auth/telegram?hash=abc&auth_date=123&next=/saved');
    expect(out).toContain('hash=redacted');
    expect(out).toContain('auth_date=redacted');
    expect(out).toContain('next=redacted');
  });

  it('leaves clean URLs untouched', () => {
    const clean = 'https://bete-et.fly.dev/en/listings?min=10000&subcity=Bole';
    expect(scrubUrl(clean)).toBe(clean);
  });

  it('returns non-URL input unchanged', () => {
    expect(scrubUrl('not a url')).toBe('not a url');
  });
});

describe('scrubProperties', () => {
  it('scrubs URL-bearing fields only', () => {
    const props = scrubProperties({
      $current_url: 'https://x.dev/cb?code=zzz',
      $referrer: 'https://x.dev/login?next=/post',
      distinct_id: 'user-1',
    });
    expect(props.$current_url).toContain('code=redacted');
    expect(props.$referrer).toContain('next=redacted');
    expect(props.distinct_id).toBe('user-1');
  });
});
