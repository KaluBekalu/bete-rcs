import type { Metadata } from 'next';
import { Noto_Sans_Ethiopic } from 'next/font/google';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { Header } from '@/components/Header';
import { BottomNav } from '@/components/BottomNav';
import { PostHogProvider } from '@/components/PostHogProvider';
import '../globals.css';

const ethiopic = Noto_Sans_Ethiopic({
  subsets: ['latin', 'ethiopic'],
  variable: '--font-ethiopic',
  display: 'swap',
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'common' });
  return {
    title: { default: `${t('appName')} — ${t('tagline')}`, template: `%s | ${t('appName')}` },
    description: t('tagline'),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        {/* Official no-flash pattern (docs: preventing-flash-before-hydration):
            an inline script in <head> runs before first paint; head placement
            is what keeps React 19 from warning about it. Light is the
            default; dark only when the user has chosen it. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(localStorage.getItem('bete:theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}})()`,
          }}
        />
      </head>
      <body className={`${ethiopic.variable} font-sans antialiased`}>
        <PostHogProvider>
          <NextIntlClientProvider>
            <Header />
            <main className="mx-auto w-full max-w-5xl px-4 pb-24">{children}</main>
            <BottomNav />
          </NextIntlClientProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}
