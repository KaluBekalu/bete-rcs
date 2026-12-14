import { getTranslations, setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { PostWizard } from '@/components/PostWizard';
import { Link } from '@/i18n/navigation';

export default async function PostPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login?next=/post`);
  const t = await getTranslations('post');

  return (
    <div className="mx-auto max-w-md">
      <div className="flex items-center justify-between pt-4">
        <h1 className="text-xl font-extrabold">{t('title')}</h1>
        <Link href="/my" className="text-sm font-semibold text-brand-700">
          {t('myListings')}
        </Link>
      </div>
      <PostWizard
        posterName={user.name}
        verified={!!user.verifiedAt}
        defaultTelegram={user.telegramUsername}
        defaultPhone={user.phone}
      />
    </div>
  );
}
