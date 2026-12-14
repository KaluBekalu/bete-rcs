import type { Metadata } from 'next';
import { getTranslations, getLocale, setRequestLocale } from 'next-intl/server';
import { prisma } from '@/lib/db';
import { listingCardInclude, toCard } from '@/lib/listings';
import { ListingCard } from '@/components/ListingCard';
import { Link } from '@/i18n/navigation';
import { VerifiedIcon } from '@/components/icons';

type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const user = await prisma.user.findUnique({ where: { id }, select: { name: true } });
  return user ? { title: user.name } : {};
}

export default async function PublicProfilePage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const [t, currentLocale, user] = await Promise.all([
    getTranslations(),
    getLocale(),
    prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, verifiedAt: true, createdAt: true },
    }),
  ]);

  if (!user) {
    return (
      <div className="rounded-card mt-8 border border-line bg-card px-6 py-16 text-center">
        <p className="font-semibold">{t('profile.notFound')}</p>
        <Link
          href="/listings"
          className="mt-4 inline-block rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white"
        >
          {t('listing.backHome')}
        </Link>
      </div>
    );
  }

  const listings = await prisma.listing.findMany({
    where: { ownerId: user.id, status: 'ACTIVE', expiresAt: { gt: new Date() } },
    include: listingCardInclude,
    orderBy: { createdAt: 'desc' },
    take: 40,
  });

  const since = new Intl.DateTimeFormat(currentLocale === 'am' ? 'am-ET' : 'en-ET', {
    year: 'numeric',
    month: 'short',
  }).format(user.createdAt);

  return (
    <div className="py-4">
      <section className="rounded-card mx-auto flex max-w-md items-center gap-4 border border-line bg-card p-4">
        <div className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-brand-100 text-xl font-bold text-brand-800">
          {user.name[0]}
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-lg font-bold">
            {user.name}
            {user.verifiedAt && <VerifiedIcon width={16} height={16} className="text-brand-600" />}
          </p>
          <p className="text-xs text-ink-soft">
            {t('profile.memberSince', { date: since })} ·{' '}
            {t('profile.activeListings', { count: listings.length })}
          </p>
        </div>
      </section>

      {listings.length > 0 && (
        <div className="grid grid-cols-1 gap-4 pt-5 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <ListingCard key={l.id} listing={toCard(l)} />
          ))}
        </div>
      )}
    </div>
  );
}
