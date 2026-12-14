import type { UserRole } from '@/lib/generated/prisma/enums';

// Where to land after signing in.
//
// An explicit same-site `next` destination wins (post flow, save-search flow,
// gated pages), with two exceptions that count as "no destination":
//   - bare '/': several flows (the Google button, the SSO cookie relays)
//     synthesize it as their default, and home is never a deliberate login
//     target;
//   - '/profile': the profile icon is the app's only visible path to the
//     login page, so next=/profile just means "I tapped sign in" — after
//     login the feed (or the admin dashboard) is the useful landing, and
//     the profile stays one tap away on the same icon.
// Without a destination, admins go to /admin and everyone else to the feed.
export function postLoginPath(role: UserRole, next: string | null | undefined): string {
  // Same-site paths only: '//host' and '/\host' are protocol-relative
  // absolute URLs to browsers — allowing them is an open redirect.
  const isPath = !!next && /^\/(?![/\\])/.test(next);
  const explicit = isPath && next !== '/' && next !== '/profile' ? next : undefined;
  if (explicit) return explicit;
  return role === 'ADMIN' ? '/admin' : '/listings';
}
