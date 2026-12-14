import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, getLocale } from 'next-intl/server';
import { getListing } from '@/lib/listings';
import { getTypicalRent } from '@/lib/medians';
import { formatPrice, relativeDays } from '@/lib/format';
import { Gallery } from '@/components/Gallery';
import { ContactBar } from '@/components/ContactBar';
import { ViewPing } from '@/components/ViewPing';
import { ReportButton } from '@/components/ReportButton';
import { Link } from '@/i18n/navigation';
import { CheckIcon, ChevronLeftIcon, MapPinIcon, VerifiedIcon, EyeIcon } from '@/components/icons';

type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const [listing, t] = await Promise.all([getListing(id), getTranslations({ locale })]);
  if (!listing) return {};
  const bd = listing.bedrooms > 0 ? `${t('listing.bd', { count: listing.bedrooms })} ` : '';
  const title = `${bd}${t(`types.${listing.propertyType}`)} — ${listing.neighborhood}, ${formatPrice(listing.priceEtb, locale)}${t('common.perMonth')}`;
  return { title, description: listing.description ?? undefined };
}

const AMENITY_KEYS = [
  'waterTank',
  'backupPower',
  'parking',
  'guard',
  'ownMeter',
  'furnished',
] as const;

export default async function ListingPage({ params }: Props) {
  const { id } = await params;
  const locale = await getLocale();
  const [listing, t] = await Promise.all([getListing(id), getTranslations()]);

  // Real 404 (status code + no-index) instead of a friendly 200; the
  // not-found.tsx next to this file renders the same card.
  if (!listing || listing.status === 'HIDDEN') notFound();

  const amenities = AMENITY_KEYS.filter((k) => listing[k]);
  const typical = await getTypicalRent(
    listing.neighborhood,
    listing.bedrooms,
    listing.propertyType
  );
  const delta =
    typical &&
    (listing.priceEtb <= typical.median * 0.95
      ? 'below'
      : listing.priceEtb >= typical.median * 1.1
        ? 'above'
        : null);

  return (
    <div className="-mx-4 pb-20">
      <ViewPing listingId={listing.id} />
      <div className="relative">
        <Gallery
          images={listing.images}
          subject={`${listing.bedrooms > 0 ? `${t('listing.bd', { count: listing.bedrooms })} ` : ''}${t(`types.${listing.propertyType}`)} · ${listing.neighborhood}`}
        />
        <Link
          href="/listings"
          aria-label={t('listing.backHome')}
          className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-stone-900 shadow"
        >
          <ChevronLeftIcon width={20} height={20} />
        </Link>
      </div>

      <div className="space-y-4 px-4 pt-4">
        {/* Price + meta */}
        <div>
          <div className="flex items-start justify-between gap-2">
            <p className="text-2xl font-extrabold">
              {formatPrice(listing.priceEtb, locale)}
              <span className="text-base font-medium text-ink-soft">{t('common.perMonth')}</span>
            </p>
            {listing.owner.verifiedAt && (
              <span className="mt-1 flex shrink-0 items-center gap-1 rounded-full bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700">
                <VerifiedIcon width={14} height={14} />
                {t('common.verified')}
              </span>
            )}
          </div>
          <p className="pt-1 text-sm text-ink-soft">
            {listing.bedrooms > 0 && <>{t('listing.bd', { count: listing.bedrooms })} · </>}
            {t('listing.bath', { count: listing.bathrooms })}
            {listing.areaSqm ? <> · {t('listing.sqm', { count: listing.areaSqm })}</> : null} ·{' '}
            {t(`types.${listing.propertyType}`)}
          </p>
          {typical && (
            <p className="flex flex-wrap items-center gap-x-2 pt-1.5 text-sm">
              <span className="text-ink-soft">
                {t('listing.typical', {
                  area: listing.neighborhood,
                  price: formatPrice(typical.median, locale),
                })}
              </span>
              {delta === 'below' && (
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                  {t('listing.belowTypical')}
                </span>
              )}
              {delta === 'above' && (
                <span className="rounded-full bg-honey-100 px-2 py-0.5 text-xs font-semibold text-honey-600">
                  {t('listing.aboveTypical')}
                </span>
              )}
            </p>
          )}
          <p className="flex items-center gap-3 pt-1 text-xs text-ink-soft">
            <span>{t('listing.posted', { time: relativeDays(listing.createdAt, locale) })}</span>
            <span className="flex items-center gap-1">
              <EyeIcon width={13} height={13} />
              {t('listing.views', { count: listing.viewCount })}
            </span>
          </p>
        </div>

        {/* Advance terms */}
        <div className="rounded-card border border-brand-100 bg-brand-50 px-4 py-3">
          <p className="text-sm font-semibold text-brand-800">
            {t('listing.advance')}: {t('listing.advanceMonths', { count: listing.advanceMonths })}
          </p>
          <p className="pt-0.5 text-xs text-brand-700">{t('listing.advanceLegal')}</p>
        </div>

        {/* Amenities */}
        {amenities.length > 0 && (
          <section>
            <h2 className="pb-2 text-sm font-bold uppercase tracking-wide text-ink-soft">
              {t('listing.amenities')}
            </h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
              {amenities.map((k) => (
                <li key={k} className="flex items-center gap-2 text-sm">
                  <CheckIcon width={16} height={16} className="text-brand-600" />
                  {t(`amenities.${k}`)}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Description */}
        {listing.description && (
          <section>
            <h2 className="pb-2 text-sm font-bold uppercase tracking-wide text-ink-soft">
              {t('listing.description')}
            </h2>
            <p className="text-[15px] leading-relaxed">{listing.description}</p>
          </section>
        )}

        {/* Location */}
        <section>
          <h2 className="pb-2 text-sm font-bold uppercase tracking-wide text-ink-soft">
            {t('listing.location')}
          </h2>
          <div className="rounded-card flex items-center gap-3 border border-line bg-card px-4 py-3">
            <MapPinIcon width={20} height={20} className="shrink-0 text-brand-600" />
            <div>
              <p className="text-sm font-semibold">
                {listing.neighborhood}, {listing.subcity}
              </p>
              {listing.locationPrecision === 'APPROXIMATE' && (
                <p className="text-xs text-ink-soft">{t('listing.approxLocation')}</p>
              )}
            </div>
          </div>
        </section>

        {/* Poster */}
        <Link
          href={`/u/${listing.owner.id}`}
          className="rounded-card flex items-center gap-3 border border-line bg-card px-4 py-3 active:bg-paper"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800">
            {listing.owner.name[0]}
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              {listing.owner.name}
              {listing.owner.verifiedAt && (
                <VerifiedIcon width={14} height={14} className="text-brand-600" />
              )}
            </p>
            <p className="text-xs text-ink-soft">
              {t('listing.memberSince', {
                date: new Intl.DateTimeFormat(locale === 'am' ? 'am-ET' : 'en-ET', {
                  year: 'numeric',
                  month: 'short',
                }).format(listing.owner.createdAt),
              })}
            </p>
          </div>
        </Link>

        <ReportButton listingId={listing.id} />
      </div>

      <ContactBar
        listingId={listing.id}
        phone={listing.contactPhone}
        telegram={listing.telegramContact}
        labels={{
          call: t('listing.call'),
          telegram: t('listing.telegram'),
          save: t('listing.save'),
          saved: t('listing.saved'),
        }}
      />
    </div>
  );
}
