'use client';

import { useState, useTransition } from 'react';
import { Link } from '@/i18n/navigation';
import {
  renewListing,
  markRented,
  hideListing,
  unhideListing,
  deleteListing,
} from '@/app/actions/listings';

type Labels = {
  renew: string;
  markRented: string;
  hide: string;
  unhide: string;
  unhideBlocked: string;
  edit: string;
  delete: string;
  deleteConfirm: string;
  actionFailed: string;
};

export function MyListingActions({
  listingId,
  status,
  labels,
}: {
  listingId: string;
  status: string;
  labels: Labels;
}) {
  const [pending, startTransition] = useTransition();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [unhideError, setUnhideError] = useState(false);
  const [failed, setFailed] = useState(false);

  // Server actions here mutate and revalidate, so the row updating IS the
  // success feedback. Failures were silent — surface them and allow retry.
  const attempt = (action: () => Promise<unknown>) =>
    startTransition(async () => {
      setFailed(false);
      try {
        await action();
      } catch {
        setFailed(true);
      }
    });

  const btn =
    'rounded-full border px-3 py-1.5 text-xs font-semibold disabled:opacity-50 transition-colors';
  const subtle = `${btn} border-line text-ink-soft`;

  return (
    <div>
      <div className="flex flex-wrap gap-2 pt-2.5">
        {(status === 'ACTIVE' || status === 'EXPIRED') && (
          <button
            type="button"
            disabled={pending}
            onClick={() => attempt(() => renewListing(listingId))}
            className={`${btn} border-brand-600 bg-brand-600 text-white`}
          >
            {labels.renew}
          </button>
        )}
        {status === 'HIDDEN' && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              attempt(async () => {
                const res = await unhideListing(listingId);
                if ('error' in res && res.error === 'reported') setUnhideError(true);
              })
            }
            className={`${btn} border-brand-600 bg-brand-600 text-white`}
          >
            {labels.unhide}
          </button>
        )}
        <Link href={`/my/edit/${listingId}`} className={subtle}>
          {labels.edit}
        </Link>
        {status === 'ACTIVE' && (
          <button
            type="button"
            disabled={pending}
            onClick={() => attempt(() => markRented(listingId))}
            className={subtle}
          >
            {labels.markRented}
          </button>
        )}
        {status !== 'HIDDEN' && (
          <button
            type="button"
            disabled={pending}
            onClick={() => attempt(() => hideListing(listingId))}
            className={subtle}
          >
            {labels.hide}
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!confirmingDelete) {
              setConfirmingDelete(true);
              setTimeout(() => setConfirmingDelete(false), 4000);
              return;
            }
            attempt(() => deleteListing(listingId));
          }}
          className={`${btn} ${
            confirmingDelete
              ? 'border-red-600 bg-red-600 text-white'
              : 'border-line text-red-600 dark:text-red-400'
          }`}
        >
          {confirmingDelete ? labels.deleteConfirm : labels.delete}
        </button>
      </div>
      {unhideError && (
        <p className="pt-2 text-xs font-medium text-red-600 dark:text-red-400">{labels.unhideBlocked}</p>
      )}
      {failed && (
        <p className="pt-2 text-xs font-medium text-red-600 dark:text-red-400">{labels.actionFailed}</p>
      )}
    </div>
  );
}
