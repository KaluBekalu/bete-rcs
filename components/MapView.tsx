'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { formatPrice } from '@/lib/format';
import { PlusIcon, MinusIcon, LocateIcon } from './icons';

export type MapListing = {
  id: string;
  priceEtb: number;
  bedrooms: number;
  propertyType: string;
  neighborhood: string;
  lat: number;
  lng: number;
  locationPrecision: 'EXACT' | 'APPROXIMATE';
  imageUrl: string | null;
};

const compact = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}K` : String(n));

export function MapView({
  listings,
  embedded = false,
}: {
  listings: MapListing[];
  // Embedded (landing teaser): no scroll-wheel zoom, no one-finger drag on
  // touch — page scrolling stays usable; buttons and pill taps still work.
  embedded?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [selected, setSelected] = useState<MapListing | null>(null);
  const [locating, setLocating] = useState(false);
  const locale = useLocale();
  const t = useTranslations();

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      zoomControl: false,
      scrollWheelZoom: !embedded,
      dragging: embedded ? !L.Browser.mobile : true,
    }).setView([9.01, 38.77], 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);
    map.on('click', () => setSelected(null));
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [embedded]);

  const locate = () => {
    const map = mapRef.current;
    if (!map || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const here: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        map.setView(here, 15);
        L.circleMarker(here, {
          radius: 7,
          color: '#ffffff',
          weight: 2,
          fillColor: '#2563eb',
          fillOpacity: 1,
        }).addTo(map);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const layer = L.layerGroup().addTo(map);
    for (const l of listings) {
      if (l.locationPrecision === 'APPROXIMATE') {
        L.circle([l.lat, l.lng], {
          radius: 250,
          color: '#0e7a4a',
          weight: 1,
          fillColor: '#0e7a4a',
          fillOpacity: 0.1,
          interactive: false,
        }).addTo(layer);
      }
      const icon = L.divIcon({
        className: 'bete-pill-anchor',
        html: `<div class="bete-price-pill">${compact(l.priceEtb)}</div>`,
        iconSize: undefined,
      });
      L.marker([l.lat, l.lng], { icon })
        .addTo(layer)
        .on('click', () => setSelected(l));
    }
    if (listings.length) {
      map.fitBounds(L.latLngBounds(listings.map((l) => [l.lat, l.lng])), {
        padding: [40, 40],
        maxZoom: 15,
      });
    }
    return () => {
      layer.remove();
    };
  }, [listings]);

  return (
    <div className="relative h-full">
      <div ref={containerRef} className="h-full w-full" />

      {/* Map controls */}
      <div className="absolute right-3 top-3 z-[1000] flex flex-col gap-1.5">
        <button
          type="button"
          aria-label={t('map.zoomIn')}
          onClick={() => mapRef.current?.zoomIn()}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-card text-ink shadow active:bg-paper"
        >
          <PlusIcon width={18} height={18} />
        </button>
        <button
          type="button"
          aria-label={t('map.zoomOut')}
          onClick={() => mapRef.current?.zoomOut()}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-card text-ink shadow active:bg-paper"
        >
          <MinusIcon width={18} height={18} />
        </button>
        {!embedded && (
          <button
            type="button"
            aria-label={t('map.locate')}
            onClick={locate}
            disabled={locating}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-card text-ink shadow active:bg-paper disabled:opacity-50"
          >
            <LocateIcon width={18} height={18} className={locating ? 'animate-pulse' : ''} />
          </button>
        )}
      </div>

      {selected && (
        <Link
          href={`/listing/${selected.id}`}
          className="absolute inset-x-3 bottom-3 z-[1000] flex items-center gap-3 rounded-card border border-line bg-card p-2.5 shadow-lg"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selected.imageUrl ?? '/seed/facade-0.svg'}
            alt=""
            width={96}
            height={72}
            className="h-[72px] w-24 flex-none rounded-lg bg-brand-50 object-cover"
          />
          <div className="min-w-0">
            <p className="font-bold">
              {formatPrice(selected.priceEtb, locale)}
              <span className="text-sm font-medium text-ink-soft">{t('common.perMonth')}</span>
            </p>
            <p className="truncate text-sm text-ink-soft">
              {selected.bedrooms > 0 && (
                <>{t('listing.bd', { count: selected.bedrooms })} · </>
              )}
              {t(`types.${selected.propertyType}`)} · {selected.neighborhood}
            </p>
          </div>
        </Link>
      )}
    </div>
  );
}
