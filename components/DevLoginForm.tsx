'use client';

import { useActionState } from 'react';
import { devLogin, type AuthState } from '@/app/actions/auth';

type Labels = {
  name: string;
  phone: string;
  phoneHint: string;
  continue: string;
  errorName: string;
  errorPhone: string;
};

export function DevLoginForm({ next, labels }: { next?: string; labels: Labels }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(devLogin, null);

  const input =
    'w-full rounded-xl border border-line bg-paper px-4 py-3 text-[15px] outline-none focus:border-brand-600';

  return (
    <form action={action} className="space-y-3">
      {next && <input type="hidden" name="next" value={next} />}
      <div>
        <label className="block pb-1 text-sm font-medium" htmlFor="name">
          {labels.name}
        </label>
        <input id="name" name="name" required minLength={2} className={input} />
        {state?.error === 'name' && (
          <p className="pt-1 text-xs text-red-600 dark:text-red-400">{labels.errorName}</p>
        )}
      </div>
      <div>
        <label className="block pb-1 text-sm font-medium" htmlFor="phone">
          {labels.phone}
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          placeholder="09..."
          required
          className={input}
        />
        <p className="pt-1 text-xs text-ink-soft">{labels.phoneHint}</p>
        {state?.error === 'phone' && (
          <p className="pt-1 text-xs text-red-600 dark:text-red-400">{labels.errorPhone}</p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-brand-600 py-3 font-semibold text-white active:bg-brand-700 disabled:opacity-60"
      >
        {pending ? '…' : labels.continue}
      </button>
    </form>
  );
}
