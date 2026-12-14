import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getAreaStats, getRentTrend } from '@/lib/market';
import { getListings, toCard } from '@/lib/listings';
import { subcityFromSlug, AREA_SLUGS } from '@/lib/areas';
import { formatPrice } from '@/lib/format';
import { ListingCard } from '@/components/ListingCard';
import {
  BanknoteIcon,
  ClockIcon,
  HomeIcon,
  TrendingUpIcon,
  TrendingDownIcon,
} from '@/components/icons';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ locale: string; subcity: string }> };

// Pre-generate the known subcity slugs; unknown slugs 404 at request time.
export function generateStaticParams() {
  return AREA_SLUGS.map((subcity) => ({ subcity }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, subcity: slug } = await params;
  const subcity = subcityFromSlug(slug);
  if (!subcity) return {};
  const t = await getTranslations({ locale, namespace: 'areas' });
  return {
    title: `${subcity} — ${t('title')}`,
    description: t('subtitle'),
  };
}

export default async function AreaPage({ params }: Props) {
  const { locale, subcity: slug } = await params;
  const subcity = subcityFromSlug(slug);
  if (!subcity) notFound();

  setRequestLocale(locale);
  const [t, stats, trend, listings] = await Promise.all([
    getTranslations('areas'),
    getAreaStats(subcity),
    getRentTrend(subcity),
    getListings({ subcity }, 6),
  ]);
  const cards = listings.map(toCard);

  const bedLabel = (beds: number) => (beds === 0 ? t('studio') : t('bedShort', { count: beds }));

  return (
    <div className="py-4">
      <p className="text-xs font-medium text-ink-soft">
        <Link href="/areas" className="hover:text-brand-700">
          {t('allAreas')}
        </Link>
      </p>
      <h1 className="pt-1 text-2xl font-extrabold">{subcity}</h1>
      <p className="pt-0.5 text-sm text-ink-soft">{t('supply', { count: stats.supply })}</p>

      {/* Headline: pooled typical rent + trend + days-to-rent */}
      {stats.overall ? (
        <div className="rounded-card mt-4 border border-line bg-card p-5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-ink-soft">
            <BanknoteIcon width={15} height={15} />
            {t('median')}
          </p>
          <p className="pt-1 text-3xl font-extrabold text-brand-700">
            {formatPrice(stats.overall.medianEtb, locale)}
          </p>
          <p className="pt-0.5 text-xs text-ink-soft">
            {t('range', {
              low: formatPrice(stats.overall.p25Etb, locale),
              high: formatPrice(stats.overall.p75Etb, locale),
            })}{' '}
            · {t('sample', { count: stats.overall.sampleCount })}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {trend && (
              <span
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  trend.pct >= 0
                    ? 'bg-brand-50 text-brand-700'
                    : 'bg-honey-100 text-honey-600'
                }`}
              >
                {trend.pct >= 0 ? (
                  <TrendingUpIcon width={13} height={13} />
                ) : (
                  <TrendingDownIcon width={13} height={13} />
                )}
                {trend.pct >= 0
                  ? t('trendUp', { pct: trend.pct, days: trend.days })
                  : t('trendDown', { pct: Math.abs(trend.pct), days: trend.days })}
              </span>
            )}
            {stats.daysToRent !== null && (
              <span className="flex items-center gap-1 rounded-full bg-line/60 px-2.5 py-1 text-xs font-semibold text-ink">
                <ClockIcon width={13} height={13} />
                {t('daysToRent', { days: stats.daysToRent })}
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-card mt-4 border border-line bg-card px-5 py-8 text-center text-sm text-ink-soft">
          {t('noData')}
        </div>
      )}

      {/* Per-bedroom breakdown */}
      {stats.byBedroom.length > 0 && (
        <section className="mt-5">
          <h2 className="text-sm font-bold">{t('perBedroom')}</h2>
          <div className="mt-2 divide-y divide-line rounded-card border border-line bg-card">
            {stats.byBedroom.map((b) => (
              <div key={b.bedrooms} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm font-medium">{bedLabel(b.bedrooms)}</span>
                <span className="text-sm font-bold text-brand-700">
                  {formatPrice(b.medianEtb, locale)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Live listings in the area */}
      {cards.length > 0 && (
        <section className="mt-6">
          <h2 className="text-sm font-bold">{t('listingsHere', { area: subcity })}</h2>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {cards.map((c, i) => (
              <ListingCard key={c.id} listing={c} eager={i < 2} />
            ))}
          </div>
          <Link
            href={`/listings?subcity=${encodeURIComponent(subcity)}`}
            className="mt-4 flex items-center justify-center gap-1.5 rounded-full border border-brand-600 py-2.5 text-sm font-semibold text-brand-700"
          >
            <HomeIcon width={16} height={16} />
            {t('viewAll', { count: stats.supply })}
          </Link>
        </section>
      )}
    </div>
  );
}
