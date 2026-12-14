'use client';

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { useSearchParams } from 'next/navigation';

export function LanguageToggle({ label }: { label: string }) {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const switchTo = locale === 'am' ? 'en' : 'am';

  return (
    <button
      type="button"
      onClick={() => {
        const query = Object.fromEntries(searchParams.entries());
        router.replace({ pathname, query }, { locale: switchTo });
      }}
      className="rounded-full border border-line bg-card px-3 py-1.5 text-sm font-medium text-ink-soft active:bg-brand-50"
    >
      {label}
    </button>
  );
}
