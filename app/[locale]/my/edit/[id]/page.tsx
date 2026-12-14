import { getTranslations, setRequestLocale } from 'next-intl/server';
import { redirect, notFound } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { prisma } from '@/lib/db';
import { PostWizard } from '@/components/PostWizard';
import { SUBCITIES } from '@/lib/constants';

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login?next=/my`);

  const listing = await prisma.listing.findUnique({
    where: { id },
    include: { images: { orderBy: { order: 'asc' } } },
  });
  if (!listing || listing.ownerId !== user.id) notFound();
  const t = await getTranslations('my');

  return (
    <div className="mx-auto max-w-md">
      <h1 className="pt-4 text-xl font-extrabold">{t('editTitle')}</h1>
      <PostWizard
        posterName={user.name}
        verified={!!user.verifiedAt}
        defaultTelegram={user.telegramUsername}
        defaultPhone={user.phone}
        listingId={listing.id}
        initial={{
          contactPhone: listing.contactPhone,
          propertyType: listing.propertyType,
          bedrooms: listing.bedrooms || 1,
          bathrooms: listing.bathrooms,
          furnished: listing.furnished,
          waterTank: listing.waterTank,
          backupPower: listing.backupPower,
          parking: listing.parking,
          guard: listing.guard,
          ownMeter: listing.ownMeter,
          images: listing.images.map((img) => ({
            url: img.url,
            thumbUrl: img.thumbUrl ?? undefined,
            width: img.width ?? undefined,
            height: img.height ?? undefined,
            hash: img.hash ?? undefined,
          })),
          priceEtb: String(listing.priceEtb),
          advanceMonths: listing.advanceMonths === 1 ? 1 : 2,
          description: listing.description ?? '',
          telegramContact: listing.telegramContact ?? '',
          subcity: (SUBCITIES as readonly string[]).includes(listing.subcity)
            ? (listing.subcity as (typeof SUBCITIES)[number])
            : 'Bole',
          neighborhood: listing.neighborhood,
          customNeighborhood: '',
          lat: listing.lat,
          lng: listing.lng,
          locationPrecision: listing.locationPrecision,
        }}
      />
    </div>
  );
}
