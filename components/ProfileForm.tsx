'use client';

import { useActionState } from 'react';
import { updateProfile, type ProfileState } from '@/app/actions/auth';
import { CheckIcon } from './icons';

type Labels = {
  name: string;
  telegram: string;
  telegramHint: string;
  save: string;
  savedOk: string;
  errorName: string;
  errorTelegram: string;
};

export function ProfileForm({
  defaultName,
  defaultTelegram,
  labels,
}: {
  defaultName: string;
  defaultTelegram: string | null;
  labels: Labels;
}) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, null);

  const input =
    'w-full rounded-xl border border-line bg-paper px-4 py-3 text-[15px] outline-none focus:border-brand-600';

  return (
    <form action={action} className="space-y-3">
      <div>
        <label className="block pb-1 text-sm font-medium" htmlFor="name">
          {labels.name}
        </label>
        <input id="name" name="name" required minLength={2} defaultValue={defaultName} className={input} />
        {state?.error === 'name' && <p className="pt-1 text-xs text-red-600 dark:text-red-400">{labels.errorName}</p>}
      </div>
      <div>
        <label className="block pb-1 text-sm font-medium" htmlFor="telegramUsername">
          {labels.telegram}
        </label>
        <input
          id="telegramUsername"
          name="telegramUsername"
          placeholder="@username"
          defaultValue={defaultTelegram ?? ''}
          className={input}
        />
        <p className="pt-1 text-xs text-ink-soft">{labels.telegramHint}</p>
        {state?.error === 'telegram' && (
          <p className="pt-1 text-xs text-red-600 dark:text-red-400">{labels.errorTelegram}</p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 py-3 font-semibold text-white active:bg-brand-700 disabled:opacity-60"
      >
        {state?.saved && !pending && <CheckIcon width={16} height={16} />}
        {pending ? '…' : state?.saved ? labels.savedOk : labels.save}
      </button>
    </form>
  );
}
