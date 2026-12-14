'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { formatPrice } from '@/lib/format';
import { VerifiedIcon } from './icons';

type Card = {
  id: string;
  priceEtb: number;
  bedrooms: number;
  propertyType: string;
  neighborhood: string;
  status: string;
  imageUrl: string | null;
  verified: boolean;
};

export function FavoritesList() {
  const t = useTranslations();
  const locale = useLocale();
  const [cards, setCards] = useState<Card[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let ids: string[] = [];
      try {
        ids = JSON.parse(localStorage.getItem('bete:saved') ?? '[]');
      } catch {}
      const cards: Card[] =
        ids.length === 0
          ? []
          : await fetch(`/api/listings?ids=${ids.join(',')}`)
              .then((r) => r.json())
              .then((d) => d.listings)
              .catch(() => []);
      if (!cancelled) setCards(cards);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (cards === null) {
    return <div className="rounded-card h-24 animate-pulse border border-line bg-card" />;
  }

  if (cards.length === 0) {
    return (
      <div className="rounded-card border border-line bg-card px-6 py-10 text-center">
        <p className="text-sm text-ink-soft">{t('saved.emptyHomes')}</p>
        <Link
          href="/listings"
          className="mt-4 inline-block rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white"
        >
          {t('saved.browse')}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {cards.map((c) => (
        <Link
          key={c.id}
          href={`/listing/${c.id}`}
          className="rounded-card flex items-center gap-3 border border-line bg-card p-2.5"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={c.imageUrl ?? '/seed/facade-0.svg'}
            alt=""
            className="h-16 w-20 flex-none rounded-lg bg-brand-50 object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold">
                {formatPrice(c.priceEtb, locale)}
                <span className="text-xs font-medium text-ink-soft">{t('common.perMonth')}</span>
              </p>
              {c.status === 'RENTED' && (
                <span className="rounded-full bg-honey-100 px-2 py-0.5 text-[11px] font-semibold text-honey-600">
                  {t('saved.rented')}
                </span>
              )}
            </div>
            <p className="flex items-center gap-1 truncate text-sm text-ink-soft">
              {c.bedrooms > 0 && <>{t('listing.bd', { count: c.bedrooms })} · </>}
              {t(`types.${c.propertyType}`)} · {c.neighborhood}
              {c.verified && <VerifiedIcon width={12} height={12} className="text-brand-600" />}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}
