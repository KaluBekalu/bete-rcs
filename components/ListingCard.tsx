'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { formatPrice, relativeDays } from '@/lib/format';
import type { ListingCardData } from '@/lib/listings';
import { VerifiedIcon } from './icons';

export function ListingCard({
  listing,
  eager = false,
}: {
  listing: ListingCardData;
  eager?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations();

  return (
    <Link href={`/listing/${listing.id}`} className="block">
      <article className="overflow-hidden rounded-card border border-line bg-card shadow-sm transition-transform active:scale-[0.99]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={listing.imageUrl ?? '/seed/facade-0.svg'}
          alt={`${listing.bedrooms > 0 ? `${t('listing.bd', { count: listing.bedrooms })} ` : ''}${t(`types.${listing.propertyType}`)} · ${listing.neighborhood}`}
          width={800}
          height={600}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : 'auto'}
          className="aspect-[4/3] w-full bg-brand-50 object-cover"
        />
        <div className="space-y-1 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-lg font-bold">
              {formatPrice(listing.priceEtb, locale)}
              <span className="text-sm font-medium text-ink-soft">{t('common.perMonth')}</span>
            </p>
            {listing.verified && (
              <span className="flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                <VerifiedIcon width={13} height={13} />
                {t('common.verified')}
              </span>
            )}
          </div>
          <p className="truncate text-sm text-ink-soft">
            {listing.bedrooms > 0 && <>{t('listing.bd', { count: listing.bedrooms })} · </>}
            {t(`types.${listing.propertyType}`)} · {listing.neighborhood}
          </p>
          <p className="text-xs text-ink-soft">
            {relativeDays(new Date(listing.createdAt), locale)}
          </p>
        </div>
      </article>
    </Link>
  );
}
