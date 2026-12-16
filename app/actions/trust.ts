'use server';

import { z } from 'zod';
import { createHash } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { rateLimit, clientIp } from '@/lib/ratelimit';
import { env } from '@/lib/env';

const AUTO_HIDE_AFTER = 3;
const MAX_SAVED_SEARCHES = 20;

const reportSchema = z.object({
  listingId: z.string().min(5).max(40),
  reason: z.enum(['STALE', 'FAKE', 'SCAM', 'WRONG_INFO', 'OTHER']),
});

export async function reportListing(input: { listingId: string; reason: string }) {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { error: 'invalid' as const };
  const user = await getSessionUser();

  const ip = await clientIp();
  if (!rateLimit(`report:${ip}`, 5, 60 * 60_000)) return { error: 'invalid' as const };

  const listing = await prisma.listing.findUnique({ where: { id: parsed.data.listingId } });
  if (!listing) return { error: 'invalid' as const };

  // One report per person per listing: logged-in users dedupe on their id,
  // anonymous reporters on a salted IP hash (unique index enforces it). The
  // salt is dedicated (falls back to SESSION_SECRET only when unset) so
  // rotating the session secret doesn't wipe dedup history.
  const dedupSalt = env.REPORT_DEDUP_SALT ?? env.SESSION_SECRET;
  const reporterHash = createHash('sha256')
    .update(`${dedupSalt}:${user?.id ?? ip}:${parsed.data.listingId}`)
    .digest('hex')
    .slice(0, 32);

  try {
    await prisma.report.create({
      data: {
        listingId: parsed.data.listingId,
        reason: parsed.data.reason,
        reporterId: user?.id,
        reporterHash,
      },
    });
  } catch {
    // duplicate report from the same person — treat as success
    return {};
  }

  // Community moderation: enough independent reports pull a listing pending review.
  const count = await prisma.report.count({ where: { listingId: parsed.data.listingId } });
  if (count >= AUTO_HIDE_AFTER && listing.status === 'ACTIVE') {
    await prisma.listing.update({
      where: { id: parsed.data.listingId },
      data: { status: 'HIDDEN' },
    });
    revalidatePath('/');
  }
  return {};
}

const savedSearchSchema = z.object({
  minPrice: z.number().int().positive().optional(),
  maxPrice: z.number().int().positive().optional(),
  bedrooms: z.number().int().min(0).max(10).optional(),
  subcity: z.string().max(40).optional(),
  furnished: z.boolean().optional(),
});

export async function saveSearch(input: z.input<typeof savedSearchSchema>) {
  const user = await getSessionUser();
  if (!user) return { error: 'unauthorized' as const };
  const parsed = savedSearchSchema.safeParse(input);
  if (!parsed.success) return { error: 'invalid' as const };
  const existing = await prisma.savedSearch.count({ where: { userId: user.id } });
  if (existing >= MAX_SAVED_SEARCHES) return { error: 'limit' as const };
  await prisma.savedSearch.create({ data: { ...parsed.data, userId: user.id } });
  revalidatePath('/saved');
  return {};
}

export async function deleteSavedSearch(id: string) {
  const user = await getSessionUser();
  if (!user) return { error: 'unauthorized' as const };
  await prisma.savedSearch.deleteMany({ where: { id, userId: user.id } });
  revalidatePath('/saved');
  return {};
}
