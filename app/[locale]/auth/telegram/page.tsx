'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';

// Relay for the custom Telegram OAuth flow: oauth.telegram.org returns the
// signed payload in the URL fragment (#tgAuthResult=base64), which servers
// never see — decode it here and forward to the existing verifier endpoint.
export default function TelegramRelayPage() {
  const t = useTranslations('auth');

  useEffect(() => {
    const fail = () => window.location.replace('/login?error=sso');
    try {
      const match = window.location.hash.match(/tgAuthResult=([A-Za-z0-9_-]+=*)/);
      if (!match) return fail();
      const json = atob(match[1].replace(/-/g, '+').replace(/_/g, '/'));
      const data: Record<string, string | number> = JSON.parse(json);
      if (!data.id || !data.hash) return fail();

      const params = new URLSearchParams();
      for (const key of ['id', 'first_name', 'last_name', 'username', 'photo_url', 'auth_date', 'hash']) {
        if (data[key] !== undefined) params.set(key, String(data[key]));
      }
      const next = new URLSearchParams(window.location.search).get('next');
      if (next?.startsWith('/')) params.set('next', next);
      window.location.replace(`/api/auth/telegram/callback?${params.toString()}`);
    } catch {
      fail();
    }
  }, []);

  return (
    <div className="flex flex-col items-center gap-3 py-24 text-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
      <p className="text-sm text-ink-soft">{t('signingIn')}</p>
    </div>
  );
}
