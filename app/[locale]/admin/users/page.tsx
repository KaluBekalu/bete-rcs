import { prisma } from '@/lib/db';
import { getAdminUser } from '@/lib/auth/admin';
import { AdminUserActions } from '@/components/admin/AdminUserActions';
import { VerifiedIcon } from '@/components/icons';

export default async function AdminUsersPage() {
  const admin = await getAdminUser();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { _count: { select: { listings: true } } },
  });

  return (
    <div className="space-y-2.5">
      {users.map((u) => (
        <div key={u.id} className="rounded-card border border-line bg-card px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              {u.name}
              {u.verifiedAt && <VerifiedIcon width={13} height={13} className="text-brand-600" />}
              {u.role === 'ADMIN' && (
                <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-700">
                  ADMIN
                </span>
              )}
              {u.bannedAt && (
                <span className="rounded-full bg-red-50 dark:bg-red-950/50 px-1.5 py-0.5 text-[10px] font-bold text-red-600 dark:text-red-400">
                  BANNED
                </span>
              )}
            </p>
            <span className="text-xs text-ink-soft">
              {u._count.listings} listing{u._count.listings === 1 ? '' : 's'}
            </span>
          </div>
          <p className="pt-0.5 text-xs text-ink-soft">
            {u.phone ?? '—'}
            {u.telegramUsername ? ` · @${u.telegramUsername}` : ''} · joined{' '}
            {u.createdAt.toISOString().slice(0, 10)}
          </p>
          <AdminUserActions
            userId={u.id}
            verified={!!u.verifiedAt}
            role={u.role}
            banned={!!u.bannedAt}
            isSelf={u.id === admin?.id}
          />
        </div>
      ))}
    </div>
  );
}
