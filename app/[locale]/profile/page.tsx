import { getTranslations, getLocale, setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { prisma } from '@/lib/db';
import { logout } from '@/app/actions/auth';
import { ProfileForm } from '@/components/ProfileForm';
import { Link } from '@/i18n/navigation';
import { BookmarkIcon, HomeIcon, VerifiedIcon } from '@/components/icons';

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login?next=/profile`);
  const [t, tAuth, currentLocale, activeCount] = await Promise.all([
    getTranslations('profile'),
    getTranslations('auth'),
    getLocale(),
    prisma.listing.count({
      where: { ownerId: user.id, status: 'ACTIVE', expiresAt: { gt: new Date() } },
    }),
  ]);

  const since = new Intl.DateTimeFormat(currentLocale === 'am' ? 'am-ET' : 'en-ET', {
    year: 'numeric',
    month: 'short',
  }).format(user.createdAt);

  return (
    <div className="mx-auto max-w-md space-y-4 py-4">
      <h1 className="text-xl font-extrabold">{t('title')}</h1>

      {/* Identity card */}
      <section className="rounded-card flex items-center gap-4 border border-line bg-card p-4">
        <div className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-brand-100 text-xl font-bold text-brand-800">
          {user.name[0]}
        </div>
        <div className="min-w-0">
          <p className="text-lg font-bold">{user.name}</p>
          <p className="text-sm text-ink-soft">{user.phone}</p>
          <p className="flex items-center gap-1.5 pt-0.5 text-xs">
            {user.verifiedAt ? (
              <span className="flex items-center gap-1 font-semibold text-brand-700">
                <VerifiedIcon width={13} height={13} />
                {t('verified')}
              </span>
            ) : (
              <span className="text-ink-soft">{t('notVerified')}</span>
            )}
            <span className="text-ink-soft">· {t('memberSince', { date: since })}</span>
          </p>
        </div>
      </section>

      {/* Quick links */}
      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/my"
          className="rounded-card flex items-center gap-2.5 border border-line bg-card px-4 py-3.5"
        >
          <HomeIcon width={18} height={18} className="text-brand-600" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{t('myListings')}</span>
            <span className="block text-xs text-ink-soft">
              {t('activeListings', { count: activeCount })}
            </span>
          </span>
        </Link>
        <Link
          href="/saved"
          className="rounded-card flex items-center gap-2.5 border border-line bg-card px-4 py-3.5"
        >
          <BookmarkIcon width={18} height={18} className="text-brand-600" />
          <span className="text-sm font-semibold">{t('savedHomes')}</span>
        </Link>
      </div>

      {/* Edit */}
      <section className="rounded-card border border-line bg-card p-4">
        <ProfileForm
          defaultName={user.name}
          defaultTelegram={user.telegramUsername}
          labels={{
            name: t('name'),
            telegram: t('telegram'),
            telegramHint: t('telegramHint'),
            save: t('save'),
            savedOk: t('savedOk'),
            errorName: tAuth('errorName'),
            errorTelegram: t('errorTelegram'),
          }}
        />
      </section>

      <form action={logout}>
        <button
          type="submit"
          className="w-full rounded-full border border-line py-3 text-sm font-semibold text-ink-soft active:bg-card"
        >
          {t('signOut')}
        </button>
      </form>
    </div>
  );
}
