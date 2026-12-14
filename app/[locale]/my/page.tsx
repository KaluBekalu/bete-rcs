import { getTranslations, getLocale, setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { prisma } from '@/lib/db';
import { daysUntil, formatPrice } from '@/lib/format';
import { Link } from '@/i18n/navigation';
import { MyListingActions } from '@/components/MyListingActions';
import { EyeIcon, PhoneIcon } from '@/components/icons';


export default async function MyListingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login?next=/my`);
  const [t, currentLocale, listings] = await Promise.all([
    getTranslations(),
    getLocale(),
    prisma.listing.findMany({
      where: { ownerId: user.id },
      include: { images: { orderBy: { order: 'asc' as const }, take: 1 } },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const statusStyle: Record<string, string> = {
    ACTIVE: 'bg-brand-50 text-brand-700',
    RENTED: 'bg-honey-100 text-honey-600',
    EXPIRED: 'bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400',
    HIDDEN: 'bg-line text-ink-soft',
  };

  return (
    <div className="mx-auto max-w-md py-4">
      <h1 className="text-xl font-extrabold">{t('my.title')}</h1>

      {listings.length === 0 ? (
        <div className="rounded-card mt-6 border border-line bg-card px-6 py-14 text-center">
          <p className="font-semibold">{t('my.empty')}</p>
          <Link
            href="/post"
            className="mt-4 inline-block rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            {t('my.postFirst')}
          </Link>
        </div>
      ) : (
        <div className="space-y-3 pt-4">
          {listings.map((l) => {
            const daysLeft = daysUntil(l.expiresAt);
            const expired = l.status === 'ACTIVE' && daysLeft === 0;
            const status = expired ? 'EXPIRED' : l.status;
            const expiringSoon = l.status === 'ACTIVE' && daysLeft > 0 && daysLeft <= 5;
            return (
              <div key={l.id} className="rounded-card border border-line bg-card p-3">
                <Link href={`/listing/${l.id}`} className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={l.images[0]?.thumbUrl ?? l.images[0]?.url ?? '/seed/facade-0.svg'}
                    alt=""
                    className="h-16 w-20 flex-none rounded-lg bg-brand-50 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold">
                        {formatPrice(l.priceEtb, currentLocale)}
                        <span className="text-xs font-medium text-ink-soft">
                          {t('common.perMonth')}
                        </span>
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusStyle[status]}`}
                      >
                        {t(`my.status.${status}`)}
                      </span>
                    </div>
                    <p className="truncate text-sm text-ink-soft">{l.neighborhood}</p>
                    <p className="flex items-center gap-3 pt-0.5 text-xs text-ink-soft">
                      <span className="flex items-center gap-1">
                        <EyeIcon width={12} height={12} />
                        {t('my.views', { count: l.viewCount })}
                      </span>
                      <span className="flex items-center gap-1">
                        <PhoneIcon width={11} height={11} />
                        {t('my.contacts', { count: l.contactCount })}
                      </span>
                      {l.status === 'ACTIVE' && !expired && (
                        <span className={expiringSoon ? 'font-semibold text-red-600 dark:text-red-400' : ''}>
                          {t('my.expiresIn', { days: daysLeft })}
                        </span>
                      )}
                    </p>
                  </div>
                </Link>
                {/* Honest loss-framing: real views, real deadline */}
                {(expiringSoon || status === 'EXPIRED') && (
                  <p className="pt-2 text-xs font-medium text-red-600 dark:text-red-400">
                    {t('my.expiringSoon', { views: l.viewCount })}
                  </p>
                )}
                <MyListingActions
                  listingId={l.id}
                  status={status}
                  labels={{
                    renew: t('my.renew'),
                    markRented: t('my.markRented'),
                    hide: t('my.hide'),
                    unhide: t('my.unhide'),
                    unhideBlocked: t('my.unhideBlocked'),
                    edit: t('my.edit'),
                    delete: t('my.delete'),
                    deleteConfirm: t('my.deleteConfirm'),
                    actionFailed: t('my.actionFailed'),
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
