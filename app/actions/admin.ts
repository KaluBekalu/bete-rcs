'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { getAdminUser } from '@/lib/auth/admin';

// Internal tooling: admin UI is English-only by design.

async function guard() {
  return getAdminUser();
}

export async function setUserVerified(userId: string, verified: boolean) {
  if (!(await guard())) return { error: 'unauthorized' as const };
  await prisma.user.update({
    where: { id: userId },
    data: { verifiedAt: verified ? new Date() : null },
  });
  revalidatePath('/admin/users');
  return {};
}

export async function setUserRole(userId: string, role: 'USER' | 'ADMIN') {
  const admin = await guard();
  if (!admin) return { error: 'unauthorized' as const };
  if (admin.id === userId) return { error: 'self' as const };
  await prisma.user.update({ where: { id: userId }, data: { role } });
  revalidatePath('/admin/users');
  return {};
}

export async function setUserBanned(userId: string, banned: boolean) {
  const admin = await guard();
  if (!admin) return { error: 'unauthorized' as const };
  if (admin.id === userId) return { error: 'self' as const };
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { bannedAt: banned ? new Date() : null },
    }),
    // Banning pulls the user's inventory; unbanning does NOT auto-restore.
    ...(banned
      ? [
          prisma.listing.updateMany({
            where: { ownerId: userId, status: 'ACTIVE' },
            data: { status: 'HIDDEN' },
          }),
        ]
      : []),
  ]);
  revalidatePath('/admin/users');
  revalidatePath('/');
  return {};
}

// Moderation queue: restore clears reports; keeping hidden also clears them
// so the queue drains either way.
export async function resolveReports(listingId: string, action: 'restore' | 'keep-hidden') {
  if (!(await guard())) return { error: 'unauthorized' as const };
  await prisma.$transaction([
    prisma.report.deleteMany({ where: { listingId } }),
    prisma.listing.update({
      where: { id: listingId },
      data: { status: action === 'restore' ? 'ACTIVE' : 'HIDDEN' },
    }),
  ]);
  revalidatePath('/admin/reports');
  revalidatePath('/');
  return {};
}
