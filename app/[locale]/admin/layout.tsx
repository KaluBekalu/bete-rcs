import { redirect } from 'next/navigation';
import { getAdminUser } from '@/lib/auth/admin';
import { Link } from '@/i18n/navigation';

// Internal tooling: English-only by design, gated on role=ADMIN.
export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const admin = await getAdminUser();
  if (!admin) redirect(`/${locale}`);

  const tab =
    'rounded-full border border-line bg-card px-3.5 py-1.5 text-sm font-medium text-ink-soft';

  return (
    <div className="py-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold">Admin</h1>
        <span className="text-xs text-ink-soft">{admin.name}</span>
      </div>
      <nav className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 pt-3">
        <Link href="/admin" className={tab}>
          Overview
        </Link>
        <Link href="/admin/users" className={tab}>
          Users
        </Link>
        <Link href="/admin/reports" className={tab}>
          Reports
        </Link>
      </nav>
      <div className="pt-4">{children}</div>
    </div>
  );
}
