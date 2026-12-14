import { ImageResponse } from 'next/og';
import { getListing } from '@/lib/listings';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Bete listing';

const fmt = (n: number) => new Intl.NumberFormat('en-ET').format(n);

export default async function OgImage({
  params,
}: {
  params: Promise<{ id: string; locale: string }>;
}) {
  const { id } = await params;
  const listing = await getListing(id);

  const meta = listing
    ? `${listing.bedrooms > 0 ? `${listing.bedrooms} bedroom ` : ''}${listing.propertyType
        .replace('_', ' ')
        .toLowerCase()} · ${listing.neighborhood}, ${listing.subcity}`
    : '';
  const advance = listing
    ? `Advance: ${listing.advanceMonths} month${listing.advanceMonths > 1 ? 's' : ''} · legal max 2`
    : '';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#faf8f4',
          padding: 64,
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: '#0e7a4a',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 34,
              fontWeight: 800,
            }}
          >
            B
          </div>
          <div style={{ fontSize: 36, fontWeight: 700, color: '#221f1a' }}>Bete</div>
        </div>

        {listing ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 10,
                fontSize: 88,
                fontWeight: 800,
                color: '#0b6540',
              }}
            >
              <span>{`ETB ${fmt(listing.priceEtb)}`}</span>
              <span style={{ fontSize: 44, color: '#6b6558' }}>/mo</span>
            </div>
            <div style={{ fontSize: 44, color: '#221f1a' }}>{meta}</div>
            <div style={{ fontSize: 30, color: '#6b6558' }}>{advance}</div>
          </div>
        ) : (
          <div style={{ fontSize: 60, fontWeight: 700, color: '#221f1a' }}>
            Find your home in Addis
          </div>
        )}

        <div style={{ fontSize: 28, color: '#6b6558' }}>Homes for rent in Addis Ababa</div>
      </div>
    ),
    size
  );
}
