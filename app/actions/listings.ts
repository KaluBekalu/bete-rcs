'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth/session';
import { notifier } from '@/lib/notify';
import { SUBCITIES, PROPERTY_TYPES } from '@/lib/constants';
import { env } from '@/lib/env';

const DAY = 24 * 60 * 60 * 1000;
const LISTING_TTL_DAYS = 30;

const imagePath = /^\/(uploads|seed)\//;
const imageSchema = z.object({
  url: z.string().regex(imagePath),
  thumbUrl: z.string().regex(imagePath).optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  hash: z.string().max(64).optional(),
});

const createSchema = z.object({
  propertyType: z.enum(PROPERTY_TYPES),
  bedrooms: z.number().int().min(0).max(10),
  bathrooms: z.number().int().min(1).max(10).default(1),
  areaSqm: z.number().int().min(5).max(2000).optional(),
  priceEtb: z.number().int().min(500).max(5_000_000),
  // Proclamation 1320/2024 caps advance rent at two months.
  advanceMonths: z.number().int().min(1).max(2),
  furnished: z.boolean().default(false),
  waterTank: z.boolean().default(false),
  backupPower: z.boolean().default(false),
  parking: z.boolean().default(false),
  guard: z.boolean().default(false),
  ownMeter: z.boolean().default(false),
  description: z.string().trim().max(1200).optional(),
  subcity: z.enum(SUBCITIES),
  neighborhood: z.string().trim().min(2).max(60),
  lat: z.number().min(8.7).max(9.2),
  lng: z.number().min(38.5).max(39.1),
  locationPrecision: z.enum(['EXACT', 'APPROXIMATE']),
  // Google/email accounts have no phone on file, so the wizard collects one.
  contactPhone: z
    .string()
    .trim()
    .regex(/^(\+251|0)9\d{8}$/),
  telegramContact: z.string().trim().regex(/^@?[a-zA-Z0-9_]{5,32}$/).optional(),
  images: z.array(imageSchema).min(1).max(8),
});

export type CreateListingInput = z.input<typeof createSchema>;

export async function createListing(input: CreateListingInput) {
  const user = await getSessionUser();
  if (!user) return { error: 'unauthorized' as const };
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { error: 'invalid' as const };
  const d = parsed.data;

  const listing = await prisma.listing.create({
    data: {
      propertyType: d.propertyType,
      bedrooms: d.bedrooms,
      bathrooms: d.bathrooms,
      areaSqm: d.areaSqm,
      priceEtb: d.priceEtb,
      advanceMonths: d.advanceMonths,
      furnished: d.furnished,
      waterTank: d.waterTank,
      backupPower: d.backupPower,
      parking: d.parking,
      guard: d.guard,
      ownMeter: d.ownMeter,
      description: d.description,
      subcity: d.subcity,
      neighborhood: d.neighborhood,
      lat: d.lat,
      lng: d.lng,
      locationPrecision: d.locationPrecision,
      contactPhone: d.contactPhone.replace(/^0/, '+251'),
      telegramContact: d.telegramContact?.replace(/^@/, '') ?? user.telegramUsername,
      expiresAt: new Date(Date.now() + LISTING_TTL_DAYS * DAY),
      ownerId: user.id,
      images: {
        create: parsed.data.images.map((img, order) => ({ ...img, order })),
      },
    },
  });
  revalidatePath('/');

  // Alert savers whose search matches the new listing (retention loop).
  after(async () => {
    const matches = await prisma.savedSearch.findMany({
      where: {
        AND: [
          { OR: [{ minPrice: null }, { minPrice: { lte: listing.priceEtb } }] },
          { OR: [{ maxPrice: null }, { maxPrice: { gte: listing.priceEtb } }] },
          { OR: [{ bedrooms: null }, { bedrooms: { lte: listing.bedrooms } }] },
          { OR: [{ subcity: null }, { subcity: listing.subcity }] },
          { OR: [{ furnished: null }, { furnished: listing.furnished }] },
        ],
        userId: { not: listing.ownerId },
      },
      include: { user: { select: { telegramId: true } } },
    });
    const base = env.PUBLIC_URL ?? 'http://localhost:3000';
    const targets = matches.filter((m) => m.user.telegramId);
    // Fan out independently: one failed Telegram send must not abort the rest
    // (the old sequential await did exactly that). allSettled lets every
    // notification attempt run; the matching saved searches are then stamped
    // in a single query.
    const results = await Promise.allSettled(
      targets.map((m) =>
        notifier.send(
          m.user.telegramId!,
          `🏠 New home matches your saved search: ETB ${listing.priceEtb.toLocaleString()}/mo in ${listing.neighborhood}. ${base}/listing/${listing.id}`
        )
      )
    );
    const notifiedIds = targets
      .filter((_, i) => results[i]?.status === 'fulfilled')
      .map((m) => m.id);
    if (notifiedIds.length > 0) {
      await prisma.savedSearch.updateMany({
        where: { id: { in: notifiedIds } },
        data: { lastNotifiedAt: new Date() },
      });
    }
  });

  return { id: listing.id };
}

async function ownListing(id: string) {
  const user = await getSessionUser();
  if (!user) return null;
  const listing = await prisma.listing.findUnique({ where: { id } });
  if (!listing || listing.ownerId !== user.id) return null;
  return listing;
}

export async function updateListing(id: string, input: CreateListingInput) {
  const listing = await ownListing(id);
  if (!listing) return { error: 'unauthorized' as const };
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { error: 'invalid' as const };
  const d = parsed.data;

  await prisma.$transaction([
    prisma.listingImage.deleteMany({ where: { listingId: id } }),
    prisma.listing.update({
      where: { id },
      data: {
        propertyType: d.propertyType,
        bedrooms: d.bedrooms,
        bathrooms: d.bathrooms,
        areaSqm: d.areaSqm,
        priceEtb: d.priceEtb,
        advanceMonths: d.advanceMonths,
        furnished: d.furnished,
        waterTank: d.waterTank,
        backupPower: d.backupPower,
        parking: d.parking,
        guard: d.guard,
        ownMeter: d.ownMeter,
        description: d.description,
        subcity: d.subcity,
        neighborhood: d.neighborhood,
        lat: d.lat,
        lng: d.lng,
        locationPrecision: d.locationPrecision,
        contactPhone: d.contactPhone.replace(/^0/, '+251'),
        telegramContact: d.telegramContact?.replace(/^@/, '') ?? null,
        images: {
          create: d.images.map((img, order) => ({ ...img, order })),
        },
      },
    }),
  ]);
  revalidatePath('/');
  revalidatePath('/my');
  revalidatePath(`/listing/${id}`);
  return { id };
}

const AUTO_HIDE_REPORTS = 3;

export async function unhideListing(id: string) {
  const listing = await ownListing(id);
  if (!listing) return { error: 'unauthorized' as const };
  // Listings pulled by community reports stay hidden until an admin reviews.
  const reports = await prisma.report.count({ where: { listingId: id } });
  if (reports >= AUTO_HIDE_REPORTS) return { error: 'reported' as const };
  await prisma.listing.update({
    where: { id },
    data: { status: 'ACTIVE', rentedAt: null, expiresAt: new Date(Date.now() + LISTING_TTL_DAYS * DAY) },
  });
  revalidatePath('/my');
  revalidatePath('/');
  return {};
}

export async function deleteListing(id: string) {
  const listing = await ownListing(id);
  if (!listing) return { error: 'unauthorized' as const };
  await prisma.listing.delete({ where: { id } });
  revalidatePath('/my');
  revalidatePath('/');
  return {};
}

export async function renewListing(id: string) {
  const listing = await ownListing(id);
  if (!listing) return { error: 'unauthorized' as const };
  await prisma.listing.update({
    where: { id },
    data: { status: 'ACTIVE', rentedAt: null, expiresAt: new Date(Date.now() + LISTING_TTL_DAYS * DAY) },
  });
  revalidatePath('/my');
  revalidatePath('/');
  return {};
}

export async function markRented(id: string) {
  const listing = await ownListing(id);
  if (!listing) return { error: 'unauthorized' as const };
  await prisma.listing.update({ where: { id }, data: { status: 'RENTED', rentedAt: new Date() } });
  revalidatePath('/my');
  revalidatePath('/');
  return {};
}

export async function hideListing(id: string) {
  const listing = await ownListing(id);
  if (!listing) return { error: 'unauthorized' as const };
  await prisma.listing.update({ where: { id }, data: { status: 'HIDDEN' } });
  revalidatePath('/my');
  revalidatePath('/');
  return {};
}
