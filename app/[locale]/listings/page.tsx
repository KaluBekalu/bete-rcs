import { getTranslations, setRequestLocale } from 'next-intl/server';
import { countListings, getListings, parseFilters, toCard, type SearchParams } from '@/lib/listings';
import { ListingFeed } from '@/components/ListingFeed';
import { FilterBar } from '@/components/FilterBar';
import { ListMapToggle } from '@/components/ListMapToggle';
import { SaveSearchButton } from '@/components/SaveSearchButton';
import { Link } from '@/i18n/navigation';
import { BanknoteIcon } from '@/components/icons';

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const filters = parseFilters(await searchParams);
  // Small first page; the client feed loads the rest on scroll.
  const [t, listings, total] = await Promise.all([
    getTranslations(),
    getListings(filters, 6),
    countListings(filters),
  ]);

  return (
    <div className="pb-4">
      <h1 className="sr-only">{t('home.title')}</h1>
      <FilterBar />
      <div className="flex items-center justify-between gap-2 py-3">
        <p className="text-sm font-medium text-ink-soft">
          {t('home.results', { count: total })}
        </p>
        <div className="flex items-center gap-3">
          <Link
            href="/areas"
            className="flex items-center gap-1 text-sm font-semibold text-brand-700"
          >
            <BanknoteIcon width={15} height={15} />
            {t('nav.areas')}
          </Link>
          {listings.length > 0 && <SaveSearchButton />}
        </div>
      </div>

      {listings.length === 0 ? (
        <div className="rounded-card border border-line bg-card px-6 py-16 text-center">
          <p className="font-semibold">{t('home.empty')}</p>
          <p className="pt-1 text-sm text-ink-soft">{t('home.emptyHint')}</p>
          <Link
            href="/listings"
            className="mt-4 inline-block rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white"
          >
            {t('home.clearFilters')}
          </Link>
          {/* Loss aversion, honestly framed: the search they built keeps
              working for them via Telegram alerts. */}
          <div className="mt-6 border-t border-line pt-5">
            <p className="pb-2 text-sm text-ink-soft">{t('home.emptyAlert')}</p>
            <div className="flex justify-center">
              <SaveSearchButton />
            </div>
          </div>
        </div>
      ) : (
        <ListingFeed
          key={JSON.stringify(filters)}
          initial={listings.map(toCard)}
          total={total}
        />
      )}
      <ListMapToggle target="map" />
    </div>
  );
}
