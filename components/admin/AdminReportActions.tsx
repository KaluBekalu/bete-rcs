'use client';

import { useTransition } from 'react';
import { resolveReports } from '@/app/actions/admin';

export function AdminReportActions({ listingId }: { listingId: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex gap-2 pt-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => resolveReports(listingId, 'restore').then(() => {}))}
        className="rounded-full border border-brand-600 bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
      >
        Restore listing
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(() => resolveReports(listingId, 'keep-hidden').then(() => {}))
        }
        className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400 disabled:opacity-50"
      >
        Keep hidden
      </button>
    </div>
  );
}
