'use client';

import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { usePathname, useRouter } from '@/i18n/navigation';
import { PRICE_PRESETS, SUBCITIES, PROPERTY_TYPES } from '@/lib/constants';
import {
  BanknoteIcon,
  BathIcon,
  BedIcon,
  CheckIcon,
  HomeIcon,
  MapPinIcon,
  SofaIcon,
  XIcon,
} from './icons';

type Pending = {
  min?: number;
  max?: number;
  bedsMin?: number;
  bedsMax?: number;
  bathsMin?: number;
  bathsMax?: number;
  subcity?: string;
  type?: string;
  furnished?: boolean;
};

type Section = 'price' | 'beds' | 'baths' | 'area' | 'type';

const compact = (n: number) => (n >= 1000 ? `${n / 1000}K` : String(n));

function priceLabel(min?: number, max?: number, currency = 'ብር') {
  if (min === undefined && max === undefined) return null;
  if (min === undefined) return `< ${compact(max!)} ${currency}`;
  if (max === undefined) return `${compact(min)}+ ${currency}`;
  return `${compact(min)}–${compact(max)} ${currency}`;
}

function rangeLabel(min: number | undefined, max: number | undefined, unit: string) {
  if (min === undefined && max === undefined) return null;
  if (min !== undefined && max !== undefined)
    return min === max ? `${min} ${unit}` : `${min}–${max} ${unit}`;
  if (min !== undefined) return `${min}+ ${unit}`;
  return `≤${max} ${unit}`;
}

function fromSearchParams(sp: URLSearchParams): Pending {
  const num = (k: string) => {
    const v = sp.get(k);
    const n = Number(v);
    return v !== null && Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  return {
    min: num('min'),
    max: num('max'),
    bedsMin: num('bedsMin') ?? num('beds'),
    bedsMax: num('bedsMax'),
    bathsMin: num('bathsMin'),
    bathsMax: num('bathsMax'),
    subcity: sp.get('subcity') ?? undefined,
    type: sp.get('type') ?? undefined,
    furnished: sp.get('furnished') === '1' ? true : undefined,
  };
}

function toQuery(p: Pending): Record<string, string> {
  const q: Record<string, string> = {};
  const set = (k: string, v: number | string | undefined) => {
    if (v !== undefined && v !== '') q[k] = String(v);
  };
  set('min', p.min);
  set('max', p.max);
  set('bedsMin', p.bedsMin);
  set('bedsMax', p.bedsMax);
  set('bathsMin', p.bathsMin);
  set('bathsMax', p.bathsMax);
  set('subcity', p.subcity);
  set('type', p.type);
  if (p.furnished) q.furnished = '1';
  return q;
}

// Section shell: icon chip + title on the header line, the live selection
// echoed on the right, muted hint below — three clear levels of hierarchy.
function SheetSection({
  refCb,
  Icon,
  title,
  summary,
  hint,
  children,
}: {
  refCb?: (el: HTMLDivElement | null) => void;
  Icon: ComponentType<{ width?: number; height?: number; className?: string }>;
  title: string;
  summary?: ReactNode;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div ref={refCb} className="scroll-mt-2 border-b border-line py-5 last:border-b-0">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-brand-50 text-brand-700">
          <Icon width={16} height={16} />
        </span>
        <h3 className="flex-1 text-[15px] font-bold">{title}</h3>
        {summary && (
          <span className="max-w-[45%] truncate text-sm font-semibold text-brand-700">
            {summary}
          </span>
        )}
      </div>
      {hint && <p className="pt-1.5 text-xs text-ink-soft">{hint}</p>}
      <div className="pt-3">{children}</div>
    </div>
  );
}

export function FilterBar() {
  const t = useTranslations('filters');
  const tTypes = useTranslations('types');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const applied = useMemo(
    () => fromSearchParams(new URLSearchParams(searchParams)),
    [searchParams]
  );
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<Pending>(applied);
  const [count, setCount] = useState<number | null>(null);
  const sectionRefs = useRef<Partial<Record<Section, HTMLDivElement | null>>>({});

  const currency = locale === 'am' ? 'ብር' : 'ETB';

  // Live count for the sheet CTA (the button states the outcome, not the action)
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const qs = new URLSearchParams(toQuery(pending)).toString();
    fetch(`/api/count?${qs}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((d) => setCount(d.count))
      .catch(() => {});
    return () => controller.abort();
  }, [pending, open]);

  const openAt = (section: Section) => {
    setPending(applied);
    setCount(null);
    setOpen(true);
    // Scroll the tapped filter's section into view once the sheet mounts.
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        sectionRefs.current[section]?.scrollIntoView({ block: 'start' })
      )
    );
  };

  const apply = (override?: Pending) => {
    router.push({ pathname, query: toQuery(override ?? pending) }, { scroll: false });
    setOpen(false);
  };

  const set = <K extends keyof Pending>(k: K, v: Pending[K]) =>
    setPending((p) => ({ ...p, [k]: v }));

  const chip = (active: boolean) =>
    `flex-none rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
      active ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-card text-ink'
    }`;
  const option = (selected: boolean) =>
    `rounded-full border px-3.5 py-2 text-sm font-medium ${
      selected ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-card text-ink'
    }`;
  const inputCls =
    'w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-[15px] outline-none focus:border-brand-600';

  const bedsSummary = rangeLabel(applied.bedsMin, applied.bedsMax, t('bd'));
  const bathsSummary = rangeLabel(applied.bathsMin, applied.bathsMax, t('bath'));

  const pickRange = (
    minKey: 'bedsMin' | 'bathsMin',
    maxKey: 'bedsMax' | 'bathsMax',
    n: number
  ) => {
    setPending((p) => {
      const minVal = p[minKey];
      const maxVal = p[maxKey];
      if (minVal === n && (maxVal === n || maxVal === undefined)) {
        return { ...p, [minKey]: undefined, [maxKey]: undefined };
      }
      if (minVal === undefined || n < minVal || maxVal !== undefined) {
        return { ...p, [minKey]: n, [maxKey]: undefined };
      }
      return { ...p, [maxKey]: n };
    });
  };

  const inRange = (minVal?: number, maxVal?: number) => (n: number) =>
    minVal !== undefined && n >= minVal && (maxVal !== undefined ? n <= maxVal : n === minVal);

  return (
    <>
      <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 pt-3">
        <button
          type="button"
          className={chip(applied.min !== undefined || applied.max !== undefined)}
          onClick={() => openAt('price')}
        >
          {priceLabel(applied.min, applied.max, currency) ?? t('price')}
        </button>
        <button type="button" className={chip(bedsSummary !== null)} onClick={() => openAt('beds')}>
          {bedsSummary ?? t('beds')}
        </button>
        <button
          type="button"
          className={chip(bathsSummary !== null)}
          onClick={() => openAt('baths')}
        >
          {bathsSummary ?? t('baths')}
        </button>
        <button type="button" className={chip(!!applied.subcity)} onClick={() => openAt('area')}>
          {applied.subcity ?? t('area')}
        </button>
        <button type="button" className={chip(!!applied.type)} onClick={() => openAt('type')}>
          {applied.type ? tTypes(applied.type) : t('type')}
        </button>
        <button
          type="button"
          className={chip(!!applied.furnished)}
          onClick={() => apply({ ...applied, furnished: applied.furnished ? undefined : true })}
        >
          {t('furnished')}
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-[1100]">
          <button
            type="button"
            aria-label="close"
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[85dvh] flex-col rounded-t-2xl bg-card pb-[env(safe-area-inset-bottom)] sm:inset-x-auto sm:left-1/2 sm:w-full sm:max-w-lg sm:-translate-x-1/2">
            <div className="mx-auto mt-2 h-1 w-10 flex-none rounded-full bg-line" />

            {/* Sheet header: top of the hierarchy */}
            <div className="flex flex-none items-center justify-between px-4 pb-2 pt-3">
              <h2 className="text-lg font-extrabold">{t('title')}</h2>
              <button
                type="button"
                aria-label="close"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-soft"
              >
                <XIcon width={15} height={15} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4">
              <SheetSection
                refCb={(el) => void (sectionRefs.current.price = el)}
                Icon={BanknoteIcon}
                title={t('price')}
                summary={priceLabel(pending.min, pending.max, currency)}
              >
                <div className="flex flex-wrap gap-2">
                  {PRICE_PRESETS.map((p) => {
                    const selected = pending.min === p.min && pending.max === p.max;
                    return (
                      <button
                        key={`${p.min}-${p.max}`}
                        type="button"
                        className={option(selected)}
                        onClick={() =>
                          setPending((prev) => ({
                            ...prev,
                            min: selected ? undefined : p.min,
                            max: selected ? undefined : p.max,
                          }))
                        }
                      >
                        {priceLabel(p.min, p.max, currency)}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 pt-3">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    placeholder={t('minPlaceholder')}
                    value={pending.min ?? ''}
                    onChange={(e) =>
                      set(
                        'min',
                        e.target.value === '' ? undefined : Math.max(0, Number(e.target.value))
                      )
                    }
                    className={inputCls}
                  />
                  <span className="text-ink-soft">–</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    placeholder={t('maxPlaceholder')}
                    value={pending.max ?? ''}
                    onChange={(e) =>
                      set(
                        'max',
                        e.target.value === '' ? undefined : Math.max(0, Number(e.target.value))
                      )
                    }
                    className={inputCls}
                  />
                </div>
              </SheetSection>

              <SheetSection
                refCb={(el) => void (sectionRefs.current.beds = el)}
                Icon={BedIcon}
                title={t('beds')}
                summary={rangeLabel(pending.bedsMin, pending.bedsMax, t('bd'))}
                hint={t('rangeHint')}
              >
                <div className="flex flex-wrap gap-2">
                  {[0, 1, 2, 3, 4].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={option(inRange(pending.bedsMin, pending.bedsMax)(n))}
                      onClick={() => pickRange('bedsMin', 'bedsMax', n)}
                    >
                      {n === 0 ? t('studio') : n}
                    </button>
                  ))}
                </div>
              </SheetSection>

              <SheetSection
                refCb={(el) => void (sectionRefs.current.baths = el)}
                Icon={BathIcon}
                title={t('baths')}
                summary={rangeLabel(pending.bathsMin, pending.bathsMax, t('bath'))}
                hint={t('rangeHint')}
              >
                <div className="flex flex-wrap gap-2">
                  {[1, 2, 3].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={option(inRange(pending.bathsMin, pending.bathsMax)(n))}
                      onClick={() => pickRange('bathsMin', 'bathsMax', n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </SheetSection>

              <SheetSection
                refCb={(el) => void (sectionRefs.current.area = el)}
                Icon={MapPinIcon}
                title={t('area')}
                summary={pending.subcity}
              >
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={option(!pending.subcity)}
                    onClick={() => set('subcity', undefined)}
                  >
                    {t('anyArea')}
                  </button>
                  {SUBCITIES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={option(pending.subcity === s)}
                      onClick={() => set('subcity', pending.subcity === s ? undefined : s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </SheetSection>

              <SheetSection
                refCb={(el) => void (sectionRefs.current.type = el)}
                Icon={HomeIcon}
                title={t('type')}
                summary={pending.type ? tTypes(pending.type) : undefined}
              >
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={option(!pending.type)}
                    onClick={() => set('type', undefined)}
                  >
                    {t('anyType')}
                  </button>
                  {PROPERTY_TYPES.map((pt) => (
                    <button
                      key={pt}
                      type="button"
                      className={option(pending.type === pt)}
                      onClick={() => set('type', pending.type === pt ? undefined : pt)}
                    >
                      {tTypes(pt)}
                    </button>
                  ))}
                </div>
              </SheetSection>

              <SheetSection
                Icon={SofaIcon}
                title={t('furnished')}
                summary={
                  pending.furnished ? <CheckIcon width={16} height={16} /> : undefined
                }
              >
                <button
                  type="button"
                  className={option(!!pending.furnished)}
                  onClick={() => set('furnished', pending.furnished ? undefined : true)}
                >
                  <span className="flex items-center gap-1.5">
                    {pending.furnished && <CheckIcon width={15} height={15} />}
                    {t('furnishedOnly')}
                  </span>
                </button>
              </SheetSection>
            </div>

            <div className="flex flex-none items-center gap-2 border-t border-line bg-card p-4 shadow-[0_-4px_12px_rgb(0_0_0/0.06)]">
              <button
                type="button"
                onClick={() => setPending({})}
                className="rounded-full border border-line px-5 py-3 text-sm font-semibold text-ink-soft"
              >
                {t('reset')}
              </button>
              <button
                type="button"
                onClick={() => apply()}
                className="flex-1 rounded-full bg-brand-600 py-3 font-semibold text-white active:bg-brand-700"
              >
                {count === null ? '…' : t('show', { count })}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
