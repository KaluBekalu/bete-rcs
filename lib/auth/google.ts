import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { env } from '@/lib/env';

// Hand-rolled Google OAuth (authorization code + PKCE). Enabled only when
// GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are configured.

export const googleEnabled = () =>
  !!env.GOOGLE_CLIENT_ID && !!env.GOOGLE_CLIENT_SECRET;

const redirectUri = () =>
  `${env.PUBLIC_URL ?? 'http://localhost:3000'}/api/auth/google/callback`;

const b64url = (buf: Buffer) =>
  buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export function buildAuthRequest(state: string) {
  const verifier = b64url(randomBytes(32));
  const challenge = b64url(createHash('sha256').update(verifier).digest());
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.searchParams.set('client_id', env.GOOGLE_CLIENT_ID!);
  url.searchParams.set('redirect_uri', redirectUri());
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'openid email profile');
  url.searchParams.set('state', state);
  url.searchParams.set('code_challenge', challenge);
  url.searchParams.set('code_challenge_method', 'S256');
  return { url: url.toString(), verifier };
}

export type GoogleProfile = { sub: string; email: string; name: string };

export async function exchangeCode(code: string, verifier: string): Promise<GoogleProfile | null> {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID!,
      client_secret: env.GOOGLE_CLIENT_SECRET!,
      code,
      code_verifier: verifier,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri(),
    }),
  });
  if (!res.ok) return null;
  const data: { id_token?: string } = await res.json();
  if (!data.id_token) return null;
  try {
    // The id_token arrives directly from Google's token endpoint over TLS,
    // so decoding (rather than re-verifying the JWS) is sufficient here.
    const payload = JSON.parse(
      Buffer.from(data.id_token.split('.')[1], 'base64url').toString('utf8')
    );
    if (!payload.sub || !payload.email) return null;
    return { sub: payload.sub, email: payload.email, name: payload.name ?? payload.email };
  } catch {
    return null;
  }
}
