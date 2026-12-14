'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useLocale, useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { compressImage } from '@/lib/client/compress';
import { createListing, updateListing } from '@/app/actions/listings';
import { HOODS, PROPERTY_TYPES, SUBCITIES } from '@/lib/constants';
import { formatPrice } from '@/lib/format';
import { CheckIcon, SendIcon, VerifiedIcon } from './icons';

const PinPicker = dynamic(() => import('./PinPicker'), { ssr: false });

type Img = { url: string; thumbUrl?: string; width?: number; height?: number; hash?: string };

type Draft = {
  propertyType: (typeof PROPERTY_TYPES)[number];
  bedrooms: number;
  bathrooms: number;
  furnished: boolean;
  waterTank: boolean;
  backupPower: boolean;
  parking: boolean;
  guard: boolean;
  ownMeter: boolean;
  images: Img[];
  priceEtb: string;
  advanceMonths: 1 | 2;
  description: string;
  contactPhone: string;
  telegramContact: string;
  subcity: (typeof SUBCITIES)[number];
  neighborhood: string;
  customNeighborhood: string;
  lat: number;
  lng: number;
  locationPrecision: 'APPROXIMATE' | 'EXACT';
};

const AMENITIES = ['furnished', 'waterTank', 'backupPower', 'parking', 'guard', 'ownMeter'] as const;

export function PostWizard({
  posterName,
  verified,
  defaultTelegram,
  defaultPhone,
  listingId,
  initial,
}: {
  posterName: string;
  verified: boolean;
  defaultTelegram: string | null;
  defaultPhone: string | null;
  // Present in edit mode: the wizard prefills and saves instead of creating.
  listingId?: string;
  initial?: Partial<Draft>;
}) {
  const t = useTranslations('post');
  const tCommon = useTranslations('common');
  const tTypes = useTranslations('types');
  const tAmenities = useTranslations('amenities');
  const locale = useLocale();
  const router = useRouter();

  const [step, setStep] = useState(1); // 0 = identity (pre-completed)
  const [uploading, setUploading] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publishedId, setPublishedId] = useState<string | null>(null);

  const [d, setD] = useState<Draft>({
    propertyType: 'CONDOMINIUM',
    bedrooms: 1,
    bathrooms: 1,
    furnished: false,
    waterTank: false,
    backupPower: false,
    parking: false,
    guard: false,
    ownMeter: false,
    images: [],
    priceEtb: '',
    advanceMonths: 2,
    description: '',
    contactPhone: defaultPhone ?? '',
    telegramContact: defaultTelegram ?? '',
    subcity: 'Bole',
    neighborhood: 'Gerji',
    customNeighborhood: '',
    lat: 9.005,
    lng: 38.815,
    locationPrecision: 'APPROXIMATE',
    ...initial,
  });
  const isEdit = !!listingId;

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  const hoods = useMemo(() => HOODS.filter((h) => h.subcity === d.subcity), [d.subcity]);
  const neighborhood = d.customNeighborhood.trim() || d.neighborhood;
  const price = Number(d.priceEtb) || 0;
  const noBedrooms = d.propertyType === 'ROOM' || d.propertyType === 'STUDIO';

  const steps = [t('stepIdentity'), t('stepHome'), t('stepPhotos'), t('stepLocation')];

  async function onFiles(files: FileList | null) {
    if (!files) return;
    setError(null);
    const room = 8 - d.images.length;
    const list = Array.from(files).slice(0, room);
    setUploading((u) => u + list.length);
    for (const file of list) {
      try {
        const blob = await compressImage(file);
        const form = new FormData();
        form.append('file', new File([blob], file.name, { type: blob.type || 'image/jpeg' }));
        const res = await fetch('/api/upload', { method: 'POST', body: form });
        if (res.ok) {
          const img: Img = await res.json();
          setD((p) => ({ ...p, images: [...p.images, img] }));
        }
      } finally {
        setUploading((u) => u - 1);
      }
    }
  }

  function pickHood(name: string) {
    const hood = hoods.find((h) => h.name === name);
    if (!hood) return;
    setD((p) => ({ ...p, neighborhood: name, customNeighborhood: '', lat: hood.lat, lng: hood.lng }));
  }

  async function publish() {
    setError(null);
    if (d.images.length === 0) return setError(t('needPhoto'));
    if (!price) return setError(t('needPrice'));
    if (!/^(\+251|0)9\d{8}$/.test(d.contactPhone.trim())) return setError(t('needPhone'));
    setPublishing(true);
    try {
      const payload = {
        propertyType: d.propertyType,
        bedrooms: noBedrooms ? 0 : d.bedrooms,
        bathrooms: d.bathrooms,
        priceEtb: price,
        advanceMonths: d.advanceMonths,
        furnished: d.furnished,
        waterTank: d.waterTank,
        backupPower: d.backupPower,
        parking: d.parking,
        guard: d.guard,
        ownMeter: d.ownMeter,
        description: d.description.trim() || undefined,
        subcity: d.subcity,
        neighborhood,
        lat: d.lat,
        lng: d.lng,
        locationPrecision: d.locationPrecision,
        contactPhone: d.contactPhone.trim(),
        telegramContact: d.telegramContact.trim() || undefined,
        images: d.images,
      };
      const res = isEdit
        ? await updateListing(listingId!, payload)
        : await createListing(payload);
      if ('id' in res && res.id) {
        setPublishedId(res.id);
        router.refresh();
      } else {
        setError(t('errorGeneric'));
      }
    } catch {
      setError(t('errorGeneric'));
    } finally {
      setPublishing(false);
    }
  }

  const chip = (active: boolean) =>
    `rounded-full border px-3.5 py-2 text-sm font-medium ${
      active ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-card text-ink'
    }`;
  const label = 'block pb-1.5 pt-4 text-sm font-semibold';
  const inputCls =
    'w-full rounded-xl border border-line bg-card px-4 py-3 text-[15px] outline-none focus:border-brand-600';

  if (publishedId) {
    return (
      <div className="rounded-card mt-8 border border-line bg-card px-6 py-14 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50">
          <CheckIcon width={30} height={30} className="text-brand-600" />
        </div>
        <p className="pt-4 text-xl font-extrabold">
          {isEdit ? t('updatedTitle') : t('successTitle')}
        </p>
        <p className="pt-2 text-sm text-ink-soft">{isEdit ? t('updatedBody') : t('successBody')}</p>
        <div className="mt-6 flex flex-col gap-2">
          <Link
            href={`/listing/${publishedId}`}
            className="rounded-full bg-brand-600 px-5 py-3 font-semibold text-white"
          >
            {t('viewListing')}
          </Link>
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(
              `${window.location.origin}/listing/${publishedId}`
            )}&text=${encodeURIComponent(
              t('shareText', { price: formatPrice(price, locale), area: neighborhood })
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-full border border-brand-600 px-5 py-3 font-semibold text-brand-700"
          >
            <SendIcon width={17} height={17} />
            {t('share')}
          </a>
          <Link
            href="/my"
            className="rounded-full border border-line px-5 py-3 font-semibold text-ink-soft"
          >
            {t('myListings')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-10">
      {/* Goal-gradient stepper: identity is already done, never start at 0% */}
      <div className="flex gap-1.5 pt-4">
        {steps.map((s, i) => (
          <div key={s} className="flex-1">
            <div
              className={`h-1.5 rounded-full ${
                i < step ? 'bg-brand-600' : i === step ? 'bg-brand-100' : 'bg-line'
              }`}
            />
            <p
              className={`pt-1 text-[10px] font-medium ${
                i <= step ? 'text-brand-700' : 'text-ink-soft'
              }`}
            >
              {i === 0 ? '✓ ' : ''}
              {s}
            </p>
          </div>
        ))}
      </div>

      {/* Live preview: the listing assembles as they build it */}
      <div className="rounded-card mt-4 flex items-center gap-3 border border-line bg-card p-2.5">
        {d.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={d.images[0].thumbUrl ?? d.images[0].url}
            alt=""
            className="h-16 w-20 flex-none rounded-lg bg-brand-50 object-cover"
          />
        ) : (
          <div className="h-16 w-20 flex-none rounded-lg border border-dashed border-line bg-paper" />
        )}
        <div className="min-w-0">
          <p className="font-bold">
            {price ? (
              <>
                {formatPrice(price, locale)}
                <span className="text-sm font-medium text-ink-soft">{tCommon('perMonth')}</span>
              </>
            ) : (
              <span className="text-ink-soft/50">{t('previewPrice')} —</span>
            )}
          </p>
          <p className="truncate text-sm text-ink-soft">
            {!noBedrooms && d.bedrooms > 0 && (
              <>{d.bedrooms} · </>
            )}
            {tTypes(d.propertyType)} · {neighborhood}
          </p>
          <p className="flex items-center gap-1 text-xs text-ink-soft">
            {posterName}
            {verified && <VerifiedIcon width={12} height={12} className="text-brand-600" />}
          </p>
        </div>
      </div>

      {step === 1 && (
        <section>
          <p className={label}>{t('type')}</p>
          <div className="flex flex-wrap gap-2">
            {PROPERTY_TYPES.map((pt) => (
              <button key={pt} type="button" className={chip(d.propertyType === pt)} onClick={() => set('propertyType', pt)}>
                {tTypes(pt)}
              </button>
            ))}
          </div>
          {!noBedrooms && (
            <>
              <p className={label}>{t('bedrooms')}</p>
              <div className="flex gap-2">
                {[1, 2, 3, 4].map((n) => (
                  <button key={n} type="button" className={chip(d.bedrooms === n)} onClick={() => set('bedrooms', n)}>
                    {n}
                  </button>
                ))}
              </div>
            </>
          )}
          <p className={label}>{t('bathrooms')}</p>
          <div className="flex gap-2">
            {[1, 2, 3].map((n) => (
              <button key={n} type="button" className={chip(d.bathrooms === n)} onClick={() => set('bathrooms', n)}>
                {n}
              </button>
            ))}
          </div>
          <p className={label}>{t('amenities')}</p>
          <div className="flex flex-wrap gap-2">
            {AMENITIES.map((a) => (
              <button key={a} type="button" className={chip(d[a])} onClick={() => set(a, !d[a])}>
                {tAmenities(a)}
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 2 && (
        <section>
          <p className={label}>{t('photos')}</p>
          <p className="pb-2 text-xs text-ink-soft">{t('photosHint')}</p>
          <div className="grid grid-cols-3 gap-2">
            {d.images.map((img, i) => (
              <div key={img.url} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.thumbUrl ?? img.url} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />
                <button
                  type="button"
                  aria-label="remove"
                  onClick={() => set('images', d.images.filter((_, j) => j !== i))}
                  className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink/70 text-xs text-white"
                >
                  ✕
                </button>
              </div>
            ))}
            {d.images.length < 8 && (
              <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line bg-card text-xs font-medium text-ink-soft">
                {uploading > 0 ? t('uploading') : `+ ${t('addPhotos')}`}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => onFiles(e.target.files)}
                />
              </label>
            )}
          </div>

          <label className={label} htmlFor="price">
            {t('price')}
          </label>
          <input
            id="price"
            type="number"
            inputMode="numeric"
            min={500}
            placeholder="15000"
            value={d.priceEtb}
            onChange={(e) => set('priceEtb', e.target.value)}
            className={inputCls}
          />

          <p className={label}>{t('advance')}</p>
          <div className="flex gap-2">
            {([1, 2] as const).map((m) => (
              <button key={m} type="button" className={chip(d.advanceMonths === m)} onClick={() => set('advanceMonths', m)}>
                {t('months', { count: m })}
              </button>
            ))}
          </div>
          <p className="pt-1 text-xs text-ink-soft">{t('advanceHint')}</p>

          <label className={label} htmlFor="desc">
            {t('description')}
          </label>
          <textarea
            id="desc"
            rows={3}
            maxLength={1200}
            placeholder={t('descriptionHint')}
            value={d.description}
            onChange={(e) => set('description', e.target.value)}
            className={inputCls}
          />

          <label className={label} htmlFor="cphone">
            {t('contactPhone')}
          </label>
          <input
            id="cphone"
            type="tel"
            inputMode="tel"
            placeholder="09..."
            value={d.contactPhone}
            onChange={(e) => set('contactPhone', e.target.value)}
            className={inputCls}
          />
          <p className="pt-1 text-xs text-ink-soft">{t('contactPhoneHint')}</p>

          <label className={label} htmlFor="tg">
            {t('telegram')}
          </label>
          <input
            id="tg"
            placeholder="@username"
            value={d.telegramContact}
            onChange={(e) => set('telegramContact', e.target.value)}
            className={inputCls}
          />
        </section>
      )}

      {step === 3 && (
        <section>
          <p className={label}>{t('subcity')}</p>
          <div className="flex flex-wrap gap-2">
            {SUBCITIES.map((s) => (
              <button
                key={s}
                type="button"
                className={chip(d.subcity === s)}
                onClick={() => {
                  const first = HOODS.find((h) => h.subcity === s);
                  setD((p) => ({
                    ...p,
                    subcity: s,
                    neighborhood: first?.name ?? '',
                    customNeighborhood: '',
                    ...(first ? { lat: first.lat, lng: first.lng } : {}),
                  }));
                }}
              >
                {s}
              </button>
            ))}
          </div>

          <p className={label}>{t('neighborhood')}</p>
          <div className="flex flex-wrap gap-2">
            {hoods.map((h) => (
              <button
                key={h.name}
                type="button"
                className={chip(neighborhood === h.name)}
                onClick={() => pickHood(h.name)}
              >
                {h.name}
              </button>
            ))}
          </div>
          <input
            aria-label={t('neighborhoodCustom')}
            placeholder={t('neighborhoodCustom')}
            value={d.customNeighborhood}
            onChange={(e) => set('customNeighborhood', e.target.value)}
            className={`${inputCls} mt-2`}
          />

          <p className={label}>{t('pin')}</p>
          <PinPicker
            center={{ lat: d.lat, lng: d.lng }}
            value={{ lat: d.lat, lng: d.lng }}
            onChange={({ lat, lng }) => setD((p) => ({ ...p, lat, lng }))}
          />

          <p className={label}>{t('precision')}</p>
          <div className="space-y-2">
            <button
              type="button"
              className={`w-full rounded-xl border px-4 py-3 text-start ${
                d.locationPrecision === 'APPROXIMATE' ? 'border-brand-600 bg-brand-50' : 'border-line bg-card'
              }`}
              onClick={() => set('locationPrecision', 'APPROXIMATE')}
            >
              <span className="block text-sm font-semibold">{t('precisionApprox')}</span>
              <span className="block pt-0.5 text-xs text-ink-soft">{t('precisionApproxHint')}</span>
            </button>
            <button
              type="button"
              className={`w-full rounded-xl border px-4 py-3 text-start ${
                d.locationPrecision === 'EXACT' ? 'border-brand-600 bg-brand-50' : 'border-line bg-card'
              }`}
              onClick={() => set('locationPrecision', 'EXACT')}
            >
              <span className="block text-sm font-semibold">{t('precisionExact')}</span>
            </button>
          </div>
        </section>
      )}

      {error && <p className="pt-3 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>}

      <div className="flex gap-2 pt-6">
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="rounded-full border border-line px-5 py-3 font-semibold text-ink-soft"
          >
            {t('back')}
          </button>
        )}
        {step < 3 ? (
          <button
            type="button"
            onClick={() => {
              if (step === 2 && d.images.length === 0) return setError(t('needPhoto'));
              if (step === 2 && !price) return setError(t('needPrice'));
              setError(null);
              setStep(step + 1);
            }}
            className="flex-1 rounded-full bg-brand-600 py-3 font-semibold text-white active:bg-brand-700"
          >
            {t('continue')}
          </button>
        ) : (
          <button
            type="button"
            disabled={publishing || uploading > 0}
            onClick={publish}
            className="flex-1 rounded-full bg-brand-600 py-3 font-semibold text-white active:bg-brand-700 disabled:opacity-60"
          >
            {publishing ? t('publishing') : isEdit ? t('saveChanges') : t('publish')}
          </button>
        )}
      </div>
    </div>
  );
}
