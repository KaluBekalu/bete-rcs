'use client';

import { useTransition } from 'react';
import { setUserVerified, setUserRole, setUserBanned } from '@/app/actions/admin';

export function AdminUserActions({
  userId,
  verified,
  role,
  banned,
  isSelf,
}: {
  userId: string;
  verified: boolean;
  role: string;
  banned: boolean;
  isSelf: boolean;
}) {
  const [pending, startTransition] = useTransition();

  const btn =
    'rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold text-ink-soft disabled:opacity-40';

  return (
    <div className="flex flex-wrap gap-1.5 pt-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => setUserVerified(userId, !verified).then(() => {}))}
        className={btn}
      >
        {verified ? 'Unverify' : 'Verify'}
      </button>
      <button
        type="button"
        disabled={pending || isSelf}
        onClick={() =>
          startTransition(() =>
            setUserRole(userId, role === 'ADMIN' ? 'USER' : 'ADMIN').then(() => {})
          )
        }
        className={btn}
      >
        {role === 'ADMIN' ? 'Remove admin' : 'Make admin'}
      </button>
      <button
        type="button"
        disabled={pending || isSelf}
        onClick={() => startTransition(() => setUserBanned(userId, !banned).then(() => {}))}
        className={`${btn} ${banned ? '' : 'text-red-600 dark:text-red-400'}`}
      >
        {banned ? 'Unban' : 'Ban'}
      </button>
    </div>
  );
}
