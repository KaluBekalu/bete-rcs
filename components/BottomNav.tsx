'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { HomeIcon, BookmarkIcon, PlusIcon, BookIcon } from './icons';

const items = [
  { href: '/listings', key: 'home', Icon: HomeIcon },
  { href: '/saved', key: 'saved', Icon: BookmarkIcon },
  { href: '/post', key: 'post', Icon: PlusIcon },
  { href: '/guide', key: 'guide', Icon: BookIcon },
] as const;

export function BottomNav() {
  const t = useTranslations('nav');
  const pathname = usePathname();

  // The listing detail page shows its own contact bar; the landing page
  // has its own CTAs and footer.
  if (pathname.startsWith('/listing/') || pathname === '/') return null;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] print:hidden">
      <div className="mx-auto flex max-w-5xl">
        {items.map(({ href, key, Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={key}
              href={href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium ${
                active ? 'text-brand-700' : 'text-ink-soft'
              }`}
            >
              <Icon width={22} height={22} strokeWidth={active ? 2.4 : 2} />
              {t(key)}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
