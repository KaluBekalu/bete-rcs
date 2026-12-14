'use client';

import { useTransition } from 'react';
import { deleteSavedSearch } from '@/app/actions/trust';
import { BellIcon } from './icons';

export function SavedSearchRow({
  id,
  label,
  deleteLabel,
}: {
  id: string;
  label: string;
  deleteLabel: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="rounded-card flex items-center justify-between gap-3 border border-line bg-card px-4 py-3">
      <p className="flex items-center gap-2 text-sm font-medium"><BellIcon width={14} height={14} className="flex-none text-brand-600" />{label}</p>
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => deleteSavedSearch(id).then(() => {}))}
        className="text-xs font-semibold text-ink-soft underline underline-offset-2 disabled:opacity-50"
      >
        {deleteLabel}
      </button>
    </div>
  );
}
