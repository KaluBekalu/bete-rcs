'use client';

import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { MapPinIcon } from './icons';

// Floating pill that flips between list and map, preserving active filters.
export function ListMapToggle({ target }: { target: 'map' | 'list' }) {
  const t = useTranslations('home');
  const searchParams = useSearchParams();
  const query = Object.fromEntries(searchParams.entries());

  return (
    <Link
      href={{ pathname: target === 'map' ? '/map' : '/listings', query }}
      className="fixed bottom-20 left-1/2 z-[1001] flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper shadow-lg"
    >
      <MapPinIcon width={16} height={16} />
      {target === 'map' ? t('map') : t('list')}
    </Link>
  );
}
