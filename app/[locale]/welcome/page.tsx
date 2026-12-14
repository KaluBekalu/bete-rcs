import { redirect } from 'next/navigation';

// The landing page moved to the root route.
export default async function WelcomeRedirect({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect(`/${locale}`);
}
