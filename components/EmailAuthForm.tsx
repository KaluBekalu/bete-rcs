'use client';

import { useActionState, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { loginWithEmail, registerWithEmail, type EmailAuthState } from '@/app/actions/auth';

type Labels = {
  name: string;
  email: string;
  password: string;
  signIn: string;
  createAccount: string;
  haveAccount: string;
  noAccount: string;
  errorName: string;
  errorEmail: string;
  errorPassword: string;
  errorExists: string;
  errorCredentials: string;
  passwordHint: string;
  showPassword: string;
  hidePassword: string;
};

export function EmailAuthForm({ next, labels }: { next?: string; labels: Labels }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  // Controlled so a failed attempt (which resets the form) keeps the email.
  const [email, setEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginState, loginAction, loginPending] = useActionState<EmailAuthState, FormData>(
    loginWithEmail,
    null
  );
  const [regState, regAction, regPending] = useActionState<EmailAuthState, FormData>(
    registerWithEmail,
    null
  );

  const state = mode === 'login' ? loginState : regState;
  const pending = mode === 'login' ? loginPending : regPending;

  const input =
    'w-full rounded-xl border border-line bg-paper px-4 py-3 text-[15px] outline-none focus:border-brand-600';
  const errorText = (key: NonNullable<EmailAuthState>['error']) => {
    switch (key) {
      case 'name':
        return labels.errorName;
      case 'email':
        return labels.errorEmail;
      case 'password':
        return labels.errorPassword;
      case 'exists':
        return labels.errorExists;
      default:
        return labels.errorCredentials;
    }
  };

  return (
    <form action={mode === 'login' ? loginAction : regAction} className="space-y-3">
      {next && <input type="hidden" name="next" value={next} />}
      {mode === 'register' && (
        <div>
          <label className="block pb-1 text-sm font-medium" htmlFor="reg-name">
            {labels.name}
          </label>
          <input id="reg-name" name="name" required minLength={2} className={input} />
        </div>
      )}
      <div>
        <label className="block pb-1 text-sm font-medium" htmlFor="auth-email">
          {labels.email}
        </label>
        <input
          id="auth-email"
          name="email"
          type="email"
          autoComplete="email"
          autoFocus
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={input}
        />
      </div>
      <div>
        <label className="block pb-1 text-sm font-medium" htmlFor="auth-password">
          {labels.password}
        </label>
        <div className="relative">
          <input
            id="auth-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            required
            minLength={mode === 'register' ? 8 : 1}
            className={`${input} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? labels.hidePassword : labels.showPassword}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink-soft"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {mode === 'register' && (
          <p className="pt-1 text-xs text-ink-soft">{labels.passwordHint}</p>
        )}
      </div>
      {state?.error && (
        <p className="text-xs font-medium text-red-600 dark:text-red-400">
          {errorText(state.error)}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-brand-600 py-3 font-semibold text-white active:bg-brand-700 disabled:opacity-60"
      >
        {pending ? '…' : mode === 'login' ? labels.signIn : labels.createAccount}
      </button>
      <button
        type="button"
        onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
        className="w-full py-1 text-center text-sm font-medium text-brand-700 underline underline-offset-2"
      >
        {mode === 'login' ? labels.noAccount : labels.haveAccount}
      </button>
    </form>
  );
}
