import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getAllAreaSummaries } from '@/lib/market';
import { subcitySlug } from '@/lib/areas';
import { formatPrice } from '@/lib/format';
import { MapPinIcon } from '@/components/icons';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'areas' });
  return { title: t('title'), description: t('subtitle') };
}

export default async function AreasIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, summaries] = await Promise.all([
    getTranslations('areas'),
    getAllAreaSummaries(),
  ]);

  return (
    <div className="py-4">
      <h1 className="text-2xl font-extrabold">{t('title')}</h1>
      <p className="pt-1 text-sm text-ink-soft">{t('subtitle')}</p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {summaries.map((a) => (
          <Link
            key={a.subcity}
            href={`/areas/${subcitySlug(a.subcity)}`}
            className="rounded-card flex items-center justify-between gap-3 border border-line bg-card p-4 active:scale-[0.99]"
          >
            <div>
              <p className="flex items-center gap-1.5 font-bold">
                <MapPinIcon width={16} height={16} className="text-brand-600" />
                {a.subcity}
              </p>
              <p className="pt-0.5 text-xs text-ink-soft">{t('supply', { count: a.supply })}</p>
            </div>
            <div className="text-right">
              {a.medianEtb ? (
                <>
                  <p className="text-xs text-ink-soft">{t('median')}</p>
                  <p className="font-bold text-brand-700">{formatPrice(a.medianEtb, locale)}</p>
                </>
              ) : (
                <p className="max-w-[10rem] text-xs text-ink-soft">{t('noData')}</p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
