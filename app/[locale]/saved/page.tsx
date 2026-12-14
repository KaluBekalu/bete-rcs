import { getTranslations, getLocale, setRequestLocale } from 'next-intl/server';
import { getSessionUser } from '@/lib/auth/session';
import { prisma } from '@/lib/db';
import { formatPrice } from '@/lib/format';
import { FavoritesList } from '@/components/FavoritesList';
import { SavedSearchRow } from '@/components/SavedSearchRow';

export default async function SavedPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, currentLocale, user] = await Promise.all([
    getTranslations(),
    getLocale(),
    getSessionUser(),
  ]);
  const searches = user
    ? await prisma.savedSearch.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
      })
    : [];

  const describe = (s: (typeof searches)[number]) => {
    const parts: string[] = [];
    if (s.minPrice || s.maxPrice) {
      const min = s.minPrice ? formatPrice(s.minPrice, currentLocale) : '0';
      const max = s.maxPrice ? formatPrice(s.maxPrice, currentLocale) : '∞';
      parts.push(`${min}–${max}`);
    } else {
      parts.push(t('saved.anyPrice'));
    }
    if (s.bedrooms !== null && s.bedrooms !== undefined)
      parts.push(t('filters.bedsN', { count: s.bedrooms }));
    if (s.subcity) parts.push(s.subcity);
    if (s.furnished) parts.push(t('filters.furnished'));
    return parts.join(' · ');
  };

  return (
    <div className="mx-auto max-w-md space-y-6 py-4">
      <h1 className="text-xl font-extrabold">{t('saved.title')}</h1>

      <section>
        <h2 className="pb-2 text-sm font-bold uppercase tracking-wide text-ink-soft">
          {t('saved.homes')}
        </h2>
        <FavoritesList />
      </section>

      <section>
        <h2 className="pb-2 text-sm font-bold uppercase tracking-wide text-ink-soft">
          {t('saved.searches')}
        </h2>
        {searches.length === 0 ? (
          <div className="rounded-card border border-line bg-card px-6 py-8 text-center">
            <p className="text-sm text-ink-soft">{t('saved.emptySearches')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {searches.map((s) => (
              <SavedSearchRow
                key={s.id}
                id={s.id}
                label={describe(s)}
                deleteLabel={t('saved.delete')}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
