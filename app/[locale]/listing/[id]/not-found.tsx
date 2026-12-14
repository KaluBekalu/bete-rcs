import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';

// Rendered with a real 404 status when a listing is missing or hidden.
export default async function ListingNotFound() {
  const t = await getTranslations('listing');
  return (
    <div className="rounded-card mt-8 border border-line bg-card px-6 py-16 text-center">
      <p className="font-semibold">{t('notFound')}</p>
      <Link
        href="/listings"
        className="mt-4 inline-block rounded-full bg-brand-600 px-5 py-2 text-sm font-semibold text-white"
      >
        {t('backHome')}
      </Link>
    </div>
  );
}
