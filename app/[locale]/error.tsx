'use client';

import { useTranslations } from 'next-intl';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('errors');
  return (
    <div className="rounded-card mt-8 border border-line bg-card px-6 py-16 text-center">
      <p className="text-lg font-bold">{t('title')}</p>
      <p className="pt-2 text-sm text-ink-soft">{t('body')}</p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 rounded-full bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white"
      >
        {t('retry')}
      </button>
    </div>
  );
}
