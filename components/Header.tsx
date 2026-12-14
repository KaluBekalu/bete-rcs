import { Suspense } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { LanguageToggle } from './LanguageToggle';
import { ThemeToggle } from './ThemeToggle';
import { UserIcon } from './icons';

export function Header() {
  const t = useTranslations('common');
  const tProfile = useTranslations('profile');
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur print:hidden">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="flex items-baseline gap-1.5">
          <span className="text-xl font-extrabold tracking-tight text-brand-700">ቤቴ</span>
          <span className="text-sm font-semibold text-ink-soft">Bete</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Suspense
            fallback={
              <span className="rounded-full border border-line bg-card px-3 py-1.5 text-sm font-medium text-ink-soft">
                {t('language')}
              </span>
            }
          >
            <LanguageToggle label={t('language')} />
          </Suspense>
          <Link
            href="/profile"
            aria-label={tProfile('title')}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-card text-ink-soft active:bg-brand-50"
          >
            <UserIcon width={18} height={18} />
          </Link>
        </div>
      </div>
    </header>
  );
}
