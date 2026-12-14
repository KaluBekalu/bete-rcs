'use client';

import { useSyncExternalStore } from 'react';
import { PhoneIcon, SendIcon, HeartIcon } from './icons';

const KEY = 'bete:saved';
const CHANGE_EVENT = 'bete:saved-change';

function readSaved(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

export function ContactBar({
  listingId,
  phone,
  telegram,
  labels,
}: {
  listingId: string;
  phone: string;
  telegram: string | null;
  labels: { call: string; telegram: string; save: string; saved: string };
}) {
  const saved = useSyncExternalStore(
    subscribe,
    () => readSaved().includes(listingId),
    () => false
  );

  const pingContact = () => {
    navigator.sendBeacon(`/api/listings/${listingId}/ping?kind=contact`);
  };

  const toggleSave = () => {
    const ids = readSaved();
    const next = ids.includes(listingId) ? ids.filter((i) => i !== listingId) : [...ids, listingId];
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2.5">
        <a
          href={`tel:${phone}`}
          onClick={pingContact}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-brand-600 py-3 font-semibold text-white active:bg-brand-700"
        >
          <PhoneIcon width={18} height={18} />
          {labels.call}
        </a>
        {telegram && (
          <a
            href={`https://t.me/${telegram.replace(/^@/, '')}`}
            onClick={pingContact}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-full border border-brand-600 py-3 font-semibold text-brand-700 active:bg-brand-50"
          >
            <SendIcon width={18} height={18} />
            {labels.telegram}
          </a>
        )}
        <button
          type="button"
          onClick={toggleSave}
          aria-pressed={saved}
          aria-label={saved ? labels.saved : labels.save}
          className={`flex h-12 w-12 items-center justify-center rounded-full border ${
            saved ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line text-ink-soft'
          }`}
        >
          <HeartIcon width={20} height={20} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
    </div>
  );
}
