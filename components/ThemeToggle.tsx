'use client';

import { useSyncExternalStore } from 'react';
import { SunIcon, MoonIcon } from './icons';

const KEY = 'bete:theme';
const EVENT = 'bete:theme-change';

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

const isDark = () =>
  typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  const toggle = () => {
    const next = !isDark();
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem(KEY, next ? 'dark' : 'light');
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="theme"
      className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-card text-ink-soft active:bg-brand-50"
    >
      {dark ? <SunIcon width={17} height={17} /> : <MoonIcon width={17} height={17} />}
    </button>
  );
}
