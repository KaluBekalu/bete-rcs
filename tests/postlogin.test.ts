import { describe, expect, it } from 'vitest';
import { postLoginPath } from '@/lib/auth/postLogin';

describe('postLoginPath', () => {
  it('honors an explicit next for everyone', () => {
    expect(postLoginPath('ADMIN', '/post')).toBe('/post');
    expect(postLoginPath('USER', '/saved')).toBe('/saved');
  });

  it('defaults admins to /admin and users to the feed', () => {
    expect(postLoginPath('ADMIN', undefined)).toBe('/admin');
    expect(postLoginPath('ADMIN', null)).toBe('/admin');
    expect(postLoginPath('USER', undefined)).toBe('/listings');
  });

  it("treats bare '/' as no destination (SSO flows synthesize it)", () => {
    expect(postLoginPath('ADMIN', '/')).toBe('/admin');
    expect(postLoginPath('USER', '/')).toBe('/listings');
  });

  it('treats the profile tab as a plain sign-in for everyone', () => {
    // The profile icon is the only visible path to /login, so next=/profile
    // must not pin users to /profile after signing in.
    expect(postLoginPath('ADMIN', '/profile')).toBe('/admin');
    expect(postLoginPath('USER', '/profile')).toBe('/listings');
  });

  it('rejects non-path destinations (open redirect guard)', () => {
    expect(postLoginPath('USER', 'https://evil.example')).toBe('/listings');
    expect(postLoginPath('ADMIN', 'javascript:alert(1)')).toBe('/admin');
    // Protocol-relative URLs pass a naive startsWith('/') check.
    expect(postLoginPath('USER', '//evil.example')).toBe('/listings');
    expect(postLoginPath('USER', '/\\evil.example')).toBe('/listings');
  });
});
