import Image from 'next/image';
import { getLocale, getTranslations, setRequestLocale } from 'next-intl/server';
import {
  BellIcon,
  BookIcon,
  CheckIcon,
  EyeIcon,
  GlobeIcon,
  HomeIcon,
  LinkedinIcon,
  MapPinIcon,
  SendIcon,
  VerifiedIcon,
} from '@/components/icons';
import { LandingMap } from '@/components/LandingMap';
import type { MapListing } from '@/components/MapView';
import { Link } from '@/i18n/navigation';
import { prisma } from '@/lib/db';
import { formatPrice } from '@/lib/format';

// Live stats come from the DB on every request — never prerender at build
// time (CI has no database).
export const dynamic = 'force-dynamic';

// Fixed deep greens: the hero reads the same in both themes.
const HERO_FROM = '#0a3d27';
const HERO_TO = '#0e7a4a';

// Computed outside the component to keep render pure (lint: react-hooks/purity).
function weekAgo(): Date {
  return new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

type HeroListing = {
  id: string;
  priceEtb: number;
  neighborhood: string;
  imageUrl: string;
  verified: boolean;
};

function MiniCard({
  listing,
  perMonth,
  locale,
  className,
}: {
  listing: HeroListing;
  perMonth: string;
  locale: string;
  className: string;
}) {
  return (
    <div
      className={`w-40 overflow-hidden rounded-2xl border border-line bg-card text-ink shadow-xl ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={listing.imageUrl} alt="" className="aspect-[4/3] w-full bg-brand-50 object-cover" />
      <div className="p-2.5">
        <p className="text-sm font-bold">
          {formatPrice(listing.priceEtb, locale)}
          <span className="text-[10px] font-medium text-ink-soft">{perMonth}</span>
        </p>
        <p className="flex items-center gap-1 truncate pt-0.5 text-[11px] text-ink-soft">
          {listing.neighborhood}
          {listing.verified && (
            <VerifiedIcon width={11} height={11} className="flex-none text-brand-600" />
          )}
        </p>
      </div>
    </div>
  );
}

export default async function LandingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tCommon, currentLocale, activeCount, actives, newThisWeek, heroRows, mapRows] = await Promise.all([
    getTranslations('welcome'),
    getTranslations('common'),
    getLocale(),
    prisma.listing.count({ where: { status: 'ACTIVE', expiresAt: { gt: new Date() } } }),
    prisma.listing.findMany({
      where: { status: 'ACTIVE', expiresAt: { gt: new Date() } },
      select: { neighborhood: true, subcity: true, priceEtb: true },
    }),
    prisma.listing.count({
      where: { status: 'ACTIVE', createdAt: { gte: weekAgo() } },
    }),
    prisma.listing.findMany({
      where: { status: 'ACTIVE', expiresAt: { gt: new Date() } },
      include: {
        images: { orderBy: { order: 'asc' as const }, take: 1 },
        owner: { select: { verifiedAt: true } },
      },
      orderBy: { viewCount: 'desc' },
      take: 2,
    }),
    prisma.listing.findMany({
      where: { status: 'ACTIVE', expiresAt: { gt: new Date() } },
      select: {
        id: true,
        priceEtb: true,
        bedrooms: true,
        propertyType: true,
        neighborhood: true,
        lat: true,
        lng: true,
        locationPrecision: true,
        images: { orderBy: { order: 'asc' as const }, take: 1, select: { url: true, thumbUrl: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
    }),
  ]);

  const mapListings: MapListing[] = mapRows.map((r) => ({
    id: r.id,
    priceEtb: r.priceEtb,
    bedrooms: r.bedrooms,
    propertyType: r.propertyType,
    neighborhood: r.neighborhood,
    lat: r.lat,
    lng: r.lng,
    locationPrecision: r.locationPrecision,
    imageUrl: r.images[0]?.thumbUrl ?? r.images[0]?.url ?? null,
  }));

  const hoodCount = new Set(actives.map((a) => a.neighborhood)).size;
  const bySubcity = new Map<string, number[]>();
  for (const a of actives) bySubcity.set(a.subcity, [...(bySubcity.get(a.subcity) ?? []), a.priceEtb]);
  const topSubcities = [...bySubcity.entries()]
    .map(([name, prices]) => ({ name, count: prices.length, median: median(prices) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const heroListings: HeroListing[] = heroRows.map((l) => ({
    id: l.id,
    priceEtb: l.priceEtb,
    neighborhood: l.neighborhood,
    imageUrl: l.images[0]?.thumbUrl ?? l.images[0]?.url ?? '/seed/facade-0.svg',
    verified: !!l.owner.verifiedAt,
  }));

  const props = [
    { Icon: VerifiedIcon, title: t('prop1Title'), body: t('prop1Body') },
    { Icon: EyeIcon, title: t('prop2Title'), body: t('prop2Body') },
    { Icon: BookIcon, title: t('prop3Title'), body: t('prop3Body') },
  ];
  const steps = [
    { title: t('how1Title'), body: t('how1Body') },
    { title: t('how2Title'), body: t('how2Body') },
    { title: t('how3Title'), body: t('how3Body') },
  ];
  const landlordPoints = [
    { Icon: BellIcon, text: t('landlord1') },
    { Icon: EyeIcon, text: t('landlord2') },
    { Icon: VerifiedIcon, text: t('landlord3') },
  ];
  const faqs = [
    { q: t('faq1Q'), a: t('faq1A') },
    { q: t('faq2Q'), a: t('faq2A') },
    { q: t('faq3Q'), a: t('faq3A') },
    { q: t('faq4Q'), a: t('faq4A') },
  ];
  // Real OSM tiles covering central Addis at z12 (static imgs, no Leaflet JS)
  const TILE_XS = [2487, 2488, 2489, 2490, 2491];
  const TILE_YS = [1944, 1945];
  const compact = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}K` : String(n));
  const pillSpots = [
    { top: '22%', left: '14%' },
    { top: '46%', left: '38%' },
    { top: '26%', left: '62%' },
    { top: '58%', left: '76%' },
    { top: '64%', left: '26%' },
  ];
  const mapPills = pillSpots
    .slice(0, topSubcities.length)
    .map((spot, i) => ({ ...spot, label: compact(topSubcities[i].median) }));

  return (
    <div className="-mx-4 -mb-24">
      {/* ——— Hero ——— */}
      <section
        className="relative overflow-hidden rounded-b-4xl px-6 pb-28 pt-12 text-white lg:pb-20 lg:pt-20"
        style={{ background: `linear-gradient(160deg, ${HERO_FROM} 0%, ${HERO_TO} 100%)` }}
      >
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-25"
          style={{ background: 'radial-gradient(closest-side, #ffffff, transparent)' }}
        />
        <div className="mx-auto grid max-w-5xl items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div className="fade-up">
            <p className="text-lg font-bold tracking-tight text-white/90">
              ቤቴ <span className="text-sm font-semibold text-white/60">Bete</span>
            </p>
            <h1 className="pt-6 text-[32px] font-extrabold leading-[1.15] lg:text-5xl">
              {t('headline')}
            </h1>
            <p className="max-w-xl pt-4 text-[15px] leading-relaxed text-white/85 lg:text-lg">
              {t('sub')}
            </p>

            <div className="flex flex-wrap gap-2 pt-5 text-[13px] font-semibold">
              <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                <HomeIcon width={14} height={14} />
                {t('statListings', { count: activeCount })}
              </span>
              <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                <MapPinIcon width={14} height={14} />
                {t('statHoods', { count: hoodCount })}
              </span>
              {newThisWeek > 0 && (
                <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                  <BellIcon width={14} height={14} />
                  {t('statNew', { count: newThisWeek })}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2.5 pt-7 sm:max-w-md sm:flex-row">
              <Link
                href="/listings"
                className="rounded-full bg-white px-8 py-3.5 text-center text-[15px] font-bold text-brand-800 shadow-lg active:bg-white/90 sm:flex-1"
              >
                {t('browseN', { count: activeCount })}{'\u00A0'}→
              </Link>
              <Link
                href="/post"
                className="rounded-full border border-white/50 px-8 py-3.5 text-center text-[15px] font-semibold text-white active:bg-white/10 sm:flex-1"
              >
                {t('post')}
              </Link>
            </div>
          </div>

          {/* Desktop: cards live inside the hero */}
          <div className="fade-up hidden justify-center gap-4 lg:flex" style={{ animationDelay: '120ms' }}>
            {heroListings.map((l, i) => (
              <MiniCard
                key={l.id}
                listing={l}
                perMonth={tCommon('perMonth')}
                locale={currentLocale}
                className={i === 0 ? '-rotate-3' : 'translate-y-4 rotate-2'}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Mobile: cards straddle the hero edge */}
      <div
        className="fade-up mx-auto -mt-20 flex max-w-md justify-center gap-4 px-6 lg:hidden"
        style={{ animationDelay: '120ms' }}
      >
        {heroListings.map((l, i) => (
          <MiniCard
            key={l.id}
            listing={l}
            perMonth={tCommon('perMonth')}
            locale={currentLocale}
            className={i === 0 ? '-rotate-3' : 'translate-y-3 rotate-2'}
          />
        ))}
      </div>

      {/* ——— Value props ——— */}
      <div className="mx-auto grid max-w-5xl gap-3 px-4 pt-12 sm:grid-cols-3">
        {props.map(({ Icon, title, body }, i) => (
          <section
            key={title}
            className="fade-up flex gap-3.5 rounded-card border border-line bg-card p-4 sm:flex-col"
            style={{ animationDelay: `${200 + i * 90}ms` }}
          >
            <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Icon width={20} height={20} />
            </div>
            <div>
              <h2 className="font-bold">{title}</h2>
              <p className="pt-1 text-sm leading-relaxed text-ink-soft">{body}</p>
            </div>
          </section>
        ))}
      </div>

      {/* ——— How it works ——— */}
      <div className="mx-auto max-w-5xl px-4 pt-14">
        <h2 className="text-center text-xl font-extrabold lg:text-2xl">{t('howTitle')}</h2>
        <div className="grid gap-6 pt-6 sm:grid-cols-3 sm:gap-4">
          {steps.map((s, i) => (
            <div key={s.title} className="fade-up flex gap-4 sm:flex-col" style={{ animationDelay: `${i * 90}ms` }}>
              <div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-brand-600 font-extrabold text-white">
                {i + 1}
              </div>
              <div>
                <h3 className="font-bold">{s.title}</h3>
                <p className="pt-1 text-sm leading-relaxed text-ink-soft">{s.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ——— Browse by area ——— */}
      <div className="mx-auto max-w-5xl px-4 pt-14">
        <h2 className="text-center text-xl font-extrabold lg:text-2xl">{t('hoodsTitle')}</h2>
        <div className="flex flex-wrap justify-center gap-2.5 pt-6">
          {topSubcities.map((h) => (
            <Link
              key={h.name}
              href={{ pathname: '/listings', query: { subcity: h.name } }}
              className="flex flex-col rounded-full border border-line bg-card px-4 py-2.5 text-sm active:bg-brand-50"
            >
              <span className="font-semibold">{h.name}</span>{' '}
              <span className="text-xs text-ink-soft">
                · {t('hoodsMedian', { price: formatPrice(h.median, currentLocale) })}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* ——— Map teaser: interactive Leaflet once scrolled into view ——— */}
      <div className="mx-auto max-w-5xl px-4 pt-10">
        <div className="fade-up relative h-64 overflow-hidden rounded-card border border-line bg-brand-50 lg:h-80">
          <LandingMap
            listings={mapListings}
            placeholder={
              <>
                {/* static tiles shown until the real map mounts */}
                <div
                  className="absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2"
                  style={{ width: 1280, height: 512, gridTemplateColumns: 'repeat(5, 256px)' }}
                >
                  {TILE_YS.flatMap((y) =>
                    TILE_XS.map((x) => (
                      <Image
                        key={`${x}-${y}`}
                        src={`https://tile.openstreetmap.org/12/${x}/${y}.png`}
                        alt=""
                        width={256}
                        height={256}
                        loading="lazy"
                        className="map-tile"
                      />
                    ))
                  )}
                </div>
                <span className="absolute bottom-1 right-2 text-[9px] text-ink-soft/70">
                  © OpenStreetMap
                </span>
                {mapPills.map((p) => (
                  <span
                    key={p.label}
                    className="absolute rounded-full border-2 border-white bg-brand-700 px-2 py-1 text-[11px] font-bold text-white shadow"
                    style={{ top: p.top, left: p.left }}
                  >
                    {p.label}
                  </span>
                ))}
              </>
            }
          />
          <Link
            href="/map"
            className="absolute bottom-3 left-1/2 z-1001 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-paper shadow-lg"
          >
            <MapPinIcon width={14} height={14} />
            {t('mapCta')}
          </Link>
        </div>
      </div>

      {/* ——— For landlords ——— */}
      <div className="mx-auto max-w-5xl px-4 pt-10">
        <section
          className="fade-up rounded-card p-6 text-white lg:flex lg:items-center lg:justify-between lg:gap-10 lg:p-10"
          style={{ background: `linear-gradient(140deg, ${HERO_FROM} 0%, ${HERO_TO} 120%)` }}
        >
          <div>
            <h2 className="text-xl font-extrabold lg:text-2xl">{t('landlordTitle')}</h2>
            <p className="pt-1.5 text-[15px] text-white/85">{t('landlordBody')}</p>
            <ul className="space-y-2.5 pt-4">
              {landlordPoints.map(({ Icon, text }) => (
                <li key={text} className="flex items-start gap-2.5 text-sm text-white/90">
                  <Icon width={16} height={16} className="mt-0.5 flex-none text-white/70" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <Link
            href="/post"
            className="mt-6 block rounded-full bg-white px-8 py-3.5 text-center text-[15px] font-bold text-brand-800 shadow-lg active:bg-white/90 lg:mt-0 lg:flex-none"
          >
            {t('landlordCta')}{'\u00A0'}→
          </Link>
        </section>
      </div>

      {/* ——— Law banner ——— */}
      <div className="mx-auto max-w-5xl px-4 pt-6">
        <div className="fade-up rounded-card border border-honey-600/25 bg-honey-100 p-4 lg:p-6">
          <p className="flex items-start gap-2 text-sm font-bold lg:text-base">
            <CheckIcon width={16} height={16} className="mt-0.5 flex-none text-honey-600" />
            {t('lawTitle')}
          </p>
          <p className="pt-1 text-sm leading-relaxed text-ink-soft">{t('lawBody')}</p>
          <Link
            href="/guide"
            className="mt-2 inline-block text-sm font-semibold text-honey-600 underline underline-offset-2"
          >
            {t('guideCta')}{'\u00A0'}→
          </Link>
        </div>
      </div>

      {/* ——— FAQ ——— */}
      <div className="mx-auto max-w-5xl px-4 pt-14">
        <h2 className="text-center text-xl font-extrabold lg:text-2xl">{t('faqTitle')}</h2>
        <div className="grid gap-3 pt-6 lg:grid-cols-2">
          {faqs.map((f) => (
            <details key={f.q} className="rounded-card group border border-line bg-card p-4">
              <summary className="cursor-pointer list-none text-sm font-bold marker:hidden">
                <span className="flex items-center justify-between gap-3">
                  {f.q}
                  <span className="text-ink-soft transition-transform group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="pt-2.5 text-sm leading-relaxed text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </div>

      {/* ——— Closing CTA ——— */}
      <div className="mx-auto max-w-md px-4 pt-14 text-center">
        <p className="text-xl font-extrabold lg:text-2xl">{t('closing')}</p>
        <Link
          href="/listings"
          className="mt-4 inline-block rounded-full bg-brand-600 px-10 py-3.5 font-bold text-white shadow-lg active:bg-brand-700"
        >
          {t('browse')}{'\u00A0'}→
        </Link>
      </div>

      {/* ——— Footer: deep-green band bookending the hero ——— */}
      <footer
        className="mt-16 rounded-t-4xl px-6 pb-8 pt-10 text-white"
        style={{ background: `linear-gradient(200deg, ${HERO_TO} -40%, ${HERO_FROM} 60%)` }}
      >
        <div className="mx-auto grid max-w-5xl gap-10 sm:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <p className="text-2xl font-extrabold tracking-tight">
              ቤቴ <span className="text-sm font-semibold text-white/60">Bete</span>
            </p>
            <p className="max-w-xs pt-2 text-[13px] leading-relaxed text-white/70">
              {t('footerTagline')}
            </p>
          </div>

          <nav className="text-sm">
            <p className="pb-3 text-[11px] font-bold uppercase tracking-wider text-white/50">
              {t('footerExplore')}
            </p>
            <ul className="space-y-2.5">
              <li>
                <Link href="/listings" className="text-white/85">
                  {t('footerBrowse')}
                </Link>
              </li>
              <li>
                <Link href="/map" className="text-white/85">
                  {t('footerMap')}
                </Link>
              </li>
              <li>
                <Link href="/post" className="text-white/85">
                  {t('footerPost')}
                </Link>
              </li>
            </ul>
          </nav>

          <nav className="text-sm">
            <p className="pb-3 text-[11px] font-bold uppercase tracking-wider text-white/50">
              {t('footerLearn')}
            </p>
            <ul className="space-y-2.5">
              <li>
                <Link href="/guide" className="text-white/85">
                  {t('footerGuide')}
                </Link>
              </li>
              <li>
                <Link href="/guide/lease" className="text-white/85">
                  {t('footerLease')}
                </Link>
              </li>
            </ul>
          </nav>

          <nav className="text-sm">
            <p className="pb-3 text-[11px] font-bold uppercase tracking-wider text-white/50">
              {t('footerContact')}
            </p>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="https://t.me/bete_etbot"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-white/85"
                >
                  <SendIcon width={15} height={15} className="text-white/60" />
                  @bete_etbot
                </a>
              </li>
              <li>
                <a
                  href="https://tibeblabs.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-white/85"
                >
                  <GlobeIcon width={15} height={15} className="text-white/60" />
                  tibeblabs.com
                </a>
              </li>
              <li>
                <a
                  href="https://www.linkedin.com/company/tibeb-labs"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-white/85"
                >
                  <LinkedinIcon width={15} height={15} className="text-white/60" />
                  LinkedIn
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mx-auto mt-10 flex max-w-5xl flex-col gap-1.5 border-t border-white/15 pt-5 text-[11px] text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Bete · Tibeb Labs</span>
          <span>{t('footerMade')}</span>
        </div>
      </footer>
    </div>
  );
}
