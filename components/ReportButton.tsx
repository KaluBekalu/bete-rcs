'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { reportListing } from '@/app/actions/trust';

const REASONS = ['STALE', 'FAKE', 'SCAM', 'WRONG_INFO', 'OTHER'] as const;

export function ReportButton({ listingId }: { listingId: string }) {
  const t = useTranslations('report');
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (done) {
    return <p className="py-3 text-center text-sm text-ink-soft">{t('thanks')}</p>;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full py-3 text-center text-sm text-ink-soft underline underline-offset-2"
      >
        {t('title')}
      </button>
      {open && (
        <div className="fixed inset-0 z-[1100]">
          <button
            type="button"
            aria-label={t('cancel')}
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-card p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <p className="pb-2 font-bold">{t('title')}</p>
            <div className="space-y-1">
              {REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    await reportListing({ listingId, reason: r }).catch(() => {});
                    setDone(true);
                    setOpen(false);
                  }}
                  className="w-full rounded-xl px-4 py-3 text-start text-[15px] active:bg-paper disabled:opacity-50"
                >
                  {t(r)}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-2 w-full rounded-full border border-line py-2.5 text-sm font-semibold text-ink-soft"
            >
              {t('cancel')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
