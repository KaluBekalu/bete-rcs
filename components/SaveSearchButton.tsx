'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/navigation';
import { saveSearch } from '@/app/actions/trust';
import { BellIcon, CheckIcon } from './icons';

// Appears once the renter has narrowed a search — the moment the alert loop
// is worth an account (value first, signup after).
export function SaveSearchButton() {
  const t = useTranslations('saved');
  const router = useRouter();
  const searchParams = useSearchParams();
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');

  const min = searchParams.get('min');
  const max = searchParams.get('max');
  const beds = searchParams.get('bedsMin') ?? searchParams.get('beds');
  const subcity = searchParams.get('subcity');
  const furnished = searchParams.get('furnished');

  const extra =
    searchParams.get('bedsMax') || searchParams.get('bathsMin') || searchParams.get('type');
  const hasFilters = !!(min || max || beds || subcity || furnished || extra);
  if (!hasFilters) return null;

  if (state === 'done') {
    return (
      <p className="flex items-center gap-1.5 pb-1 text-sm font-medium text-brand-700">
        <CheckIcon width={15} height={15} />
        {t('searchSaved')}
      </p>
    );
  }

  return (
    <button
      type="button"
      disabled={state === 'busy'}
      onClick={async () => {
        setState('busy');
        const res = await saveSearch({
          minPrice: min ? Number(min) : undefined,
          maxPrice: max ? Number(max) : undefined,
          bedrooms: beds ? Number(beds) : undefined,
          subcity: subcity ?? undefined,
          furnished: furnished === '1' ? true : undefined,
        }).catch(() => ({ error: 'network' as const }));
        if ('error' in res && res.error) {
          if (res.error === 'unauthorized') {
            router.push(
              `/login?next=${encodeURIComponent(`/listings?${searchParams.toString()}`)}`
            );
          } else {
            // Failure must be visible — a silent "done" teaches users the
            // button is broken. The button stays tappable to retry.
            setState('error');
          }
          return;
        }
        setState('done');
      }}
      className={`flex items-center gap-1.5 pb-1 text-sm font-semibold underline underline-offset-2 disabled:opacity-50 ${
        state === 'error' ? 'text-red-600 dark:text-red-400' : 'text-brand-700'
      }`}
    >
      <BellIcon width={14} height={14} />
      {state === 'error' ? t('saveFailed') : t('saveSearch')}
    </button>
  );
}
