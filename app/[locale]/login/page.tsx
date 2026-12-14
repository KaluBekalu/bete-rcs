import { getTranslations, setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth/session';
import { postLoginPath } from '@/lib/auth/postLogin';
import { googleEnabled } from '@/lib/auth/google';
import { env } from '@/lib/env';
import { DevLoginForm } from '@/components/DevLoginForm';
import { EmailAuthForm } from '@/components/EmailAuthForm';
import { TelegramLoginButton } from '@/components/TelegramLoginButton';
import { CheckIcon } from '@/components/icons';

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { next, error } = await searchParams;
  const user = await getSessionUser();
  if (user) redirect(`/${locale}${postLoginPath(user.role, next)}`);
  const t = await getTranslations('auth');
  const isDev = env.AUTH_PROVIDER === 'dev';
  const hasGoogle = googleEnabled();
  // The widget shows Telegram's own 'Bot domain invalid' error unless the
  // domain is registered via BotFather — keep it off until then.
  const telegramBot =
    env.TELEGRAM_LOGIN_ENABLED === '1' && env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_BOT_USERNAME
      ? env.TELEGRAM_BOT_USERNAME
      : null;

  // Contextual headline: reflect what the visitor was trying to do
  // (reciprocity — the page continues their task instead of interrupting it).
  const saving = next?.startsWith('/listings') || next?.startsWith('/saved');
  const posting = next?.startsWith('/post') || next?.startsWith('/my');
  const title = posting ? t('titlePost') : saving ? t('titleSave') : t('title');
  const subtitle = saving ? t('subtitleSave') : t('subtitle');

  const benefits = [t('benefit1'), t('benefit2'), t('benefit3')];

  return (
    <div className="mx-auto max-w-md py-8">
      <p className="text-2xl font-extrabold tracking-tight text-brand-700">ቤቴ</p>
      <h1 className="pt-4 text-2xl font-extrabold">{title}</h1>
      <p className="pt-2 text-sm text-ink-soft">{subtitle}</p>

      {/* What an account unlocks — value before the ask */}
      <ul className="flex flex-col gap-1.5 pt-4 sm:flex-row sm:flex-wrap sm:gap-x-4">
        {benefits.map((b) => (
          <li key={b} className="flex items-center gap-1.5 text-[13px] text-ink-soft">
            <CheckIcon width={14} height={14} className="flex-none text-brand-600" />
            {b}
          </li>
        ))}
      </ul>

      {error === 'sso' && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600 dark:bg-red-950/50 dark:text-red-400">
          {t('errorSso')}
        </p>
      )}

      {hasGoogle && (
        <a
          href={`/api/auth/google?next=${encodeURIComponent(next ?? '/')}`}
          className="relative mt-6 flex items-center justify-center gap-2.5 rounded-full border border-line bg-card py-3 font-semibold active:bg-paper"
        >
          <GoogleMark />
          {t('google')}
          <span className="absolute -top-2 right-4 rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">
            {t('fastest')}
          </span>
        </a>
      )}
      {telegramBot && (
        <TelegramLoginButton
          botId={env.TELEGRAM_BOT_TOKEN!.split(':')[0]}
          label={t('telegram')}
          next={next}
        />
      )}

      {(hasGoogle || telegramBot) && (
        <div className="flex items-center gap-3 py-5">
          <div className="h-px flex-1 bg-line" />
          <span className="text-xs font-medium text-ink-soft">{t('or')}</span>
          <div className="h-px flex-1 bg-line" />
        </div>
      )}

      <div
        className={`rounded-card border border-line bg-card p-4 ${
          hasGoogle || telegramBot ? '' : 'mt-6'
        }`}
      >
        <EmailAuthForm
          next={next}
          labels={{
            name: t('name'),
            email: t('email'),
            password: t('password'),
            signIn: t('signIn'),
            createAccount: t('createAccount'),
            haveAccount: t('haveAccount'),
            noAccount: t('noAccount'),
            errorName: t('errorName'),
            errorEmail: t('errorEmail'),
            errorPassword: t('errorPassword'),
            errorExists: t('errorExists'),
            errorCredentials: t('errorCredentials'),
            passwordHint: t('passwordHint'),
            showPassword: t('showPassword'),
            hidePassword: t('hidePassword'),
          }}
        />
      </div>

      {isDev && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-medium text-ink-soft">
            {t('devTitle')}
          </summary>
          <div className="rounded-card mt-3 border border-line bg-card p-4">
            <DevLoginForm
              next={next}
              labels={{
                name: t('name'),
                phone: t('phone'),
                phoneHint: t('phoneHint'),
                continue: t('continue'),
                errorName: t('errorName'),
                errorPhone: t('errorPhone'),
              }}
            />
          </div>
        </details>
      )}
      {isDev && <p className="pt-3 text-center text-xs text-ink-soft">{t('devNote')}</p>}
    </div>
  );
}
