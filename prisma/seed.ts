import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../lib/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import type { PropertyType, ListingStatus } from '../lib/generated/prisma/enums';

// Seeding works the same against any database — local docker, Neon, CI — the
// target is simply whatever DATABASE_URL points at. Two layers:
//
//   npm run db:seed         core only: upsert the admin account from
//                           SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.
//                           Idempotent, safe anywhere, any time.
//   npm run db:seed:demo    core + wipe-and-recreate the demo dataset.
//                           Refuses non-local hosts unless --yes is passed.
//
// The demo wipe only removes the fixed demo users below (cascading their
// listings/images/favorites); the admin and real signups survive a reseed.

const DATABASE_URL = process.env.DATABASE_URL!;
const adapter = new PrismaPg({ connectionString: DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const argv = process.argv.slice(2);
const DEMO = argv.includes('--demo');
const YES = argv.includes('--yes');

// Deterministic PRNG so re-seeding produces identical data
function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20260710);
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
const between = (min: number, max: number) => min + rand() * (max - min);
const intBetween = (min: number, max: number) => Math.round(between(min, max));

type Hood = {
  name: string;
  subcity: string;
  lat: number;
  lng: number;
  // multiplier over base price band; condo sites cheaper, Bole core pricier
  mult: number;
  kinds: PropertyType[];
};

const HOODS: Hood[] = [
  { name: 'Bole Medhanealem', subcity: 'Bole', lat: 9.012, lng: 38.786, mult: 1.6, kinds: ['APARTMENT', 'STUDIO'] },
  { name: 'Bole Michael', subcity: 'Bole', lat: 8.995, lng: 38.775, mult: 1.4, kinds: ['APARTMENT', 'STUDIO', 'HOUSE'] },
  { name: 'Gerji', subcity: 'Bole', lat: 9.005, lng: 38.815, mult: 1.0, kinds: ['CONDOMINIUM', 'APARTMENT', 'ROOM'] },
  { name: 'Megenagna', subcity: 'Yeka', lat: 9.02, lng: 38.801, mult: 1.1, kinds: ['APARTMENT', 'CONDOMINIUM', 'STUDIO'] },
  { name: 'CMC', subcity: 'Yeka', lat: 9.024, lng: 38.836, mult: 1.05, kinds: ['CONDOMINIUM', 'APARTMENT', 'HOUSE'] },
  { name: 'Summit', subcity: 'Yeka', lat: 9.005, lng: 38.855, mult: 0.95, kinds: ['CONDOMINIUM', 'APARTMENT', 'ROOM'] },
  { name: 'Kotebe', subcity: 'Yeka', lat: 9.033, lng: 38.83, mult: 0.8, kinds: ['HOUSE', 'ROOM', 'GROUND_PLUS'] },
  { name: 'Ayat', subcity: 'Lemi Kura', lat: 9.028, lng: 38.873, mult: 0.85, kinds: ['CONDOMINIUM', 'GROUND_PLUS', 'ROOM'] },
  { name: 'Bole Arabsa', subcity: 'Lemi Kura', lat: 8.978, lng: 38.86, mult: 0.7, kinds: ['CONDOMINIUM', 'ROOM'] },
  { name: 'Kazanchis', subcity: 'Kirkos', lat: 9.018, lng: 38.77, mult: 1.45, kinds: ['APARTMENT', 'STUDIO'] },
  { name: 'Meskel Flower', subcity: 'Kirkos', lat: 8.996, lng: 38.76, mult: 1.25, kinds: ['APARTMENT', 'HOUSE'] },
  { name: 'Piassa', subcity: 'Arada', lat: 9.035, lng: 38.75, mult: 0.95, kinds: ['APARTMENT', 'ROOM', 'STUDIO'] },
  { name: 'Arat Kilo', subcity: 'Arada', lat: 9.033, lng: 38.763, mult: 0.9, kinds: ['APARTMENT', 'ROOM'] },
  { name: 'Mexico', subcity: 'Lideta', lat: 9.01, lng: 38.743, mult: 1.1, kinds: ['APARTMENT', 'STUDIO', 'ROOM'] },
  { name: 'Sarbet', subcity: 'Nifas Silk-Lafto', lat: 8.993, lng: 38.735, mult: 1.15, kinds: ['APARTMENT', 'HOUSE'] },
  { name: 'Gotera', subcity: 'Nifas Silk-Lafto', lat: 8.977, lng: 38.757, mult: 0.9, kinds: ['CONDOMINIUM', 'APARTMENT'] },
  { name: 'Lebu', subcity: 'Nifas Silk-Lafto', lat: 8.95, lng: 38.72, mult: 0.75, kinds: ['CONDOMINIUM', 'GROUND_PLUS', 'ROOM'] },
  { name: 'Jemo', subcity: 'Nifas Silk-Lafto', lat: 8.94, lng: 38.7, mult: 0.7, kinds: ['CONDOMINIUM', 'ROOM'] },
  { name: 'Ayer Tena', subcity: 'Kolfe Keranio', lat: 8.98, lng: 38.687, mult: 0.65, kinds: ['HOUSE', 'ROOM', 'GROUND_PLUS'] },
  { name: 'Shiro Meda', subcity: 'Gullele', lat: 9.06, lng: 38.75, mult: 0.6, kinds: ['ROOM', 'HOUSE'] },
  { name: 'Saris', subcity: 'Akaky Kaliti', lat: 8.95, lng: 38.76, mult: 0.75, kinds: ['CONDOMINIUM', 'HOUSE', 'ROOM'] },
  { name: 'Tulu Dimtu', subcity: 'Akaky Kaliti', lat: 8.87, lng: 38.79, mult: 0.55, kinds: ['CONDOMINIUM', 'ROOM'] },
];

// Base monthly price bands in ETB by type and bedrooms (mass-market weighted)
function basePrice(type: PropertyType, bedrooms: number): number {
  switch (type) {
    case 'ROOM':
      return intBetween(3500, 8000);
    case 'STUDIO':
      return intBetween(9000, 18000);
    case 'CONDOMINIUM':
      return [0, 12000, 18000, 28000][bedrooms] + intBetween(-2000, 6000);
    case 'APARTMENT':
      return [0, 22000, 38000, 60000][bedrooms] + intBetween(-4000, 15000);
    case 'HOUSE':
      return [0, 15000, 28000, 45000][bedrooms] + intBetween(-3000, 12000);
    case 'GROUND_PLUS':
      return [0, 0, 35000, 55000][Math.max(2, bedrooms)] + intBetween(0, 20000);
  }
}

function bedroomsFor(type: PropertyType): number {
  if (type === 'ROOM' || type === 'STUDIO') return 0;
  if (type === 'CONDOMINIUM') return pick([1, 1, 2, 2, 2, 3]);
  if (type === 'GROUND_PLUS') return pick([2, 3, 3]);
  return pick([1, 2, 2, 2, 3, 3]);
}

const IMG = {
  APARTMENT: ['facade', 'living', 'bedroom'],
  CONDOMINIUM: ['facade', 'living', 'bedroom'],
  STUDIO: ['living', 'bedroom'],
  ROOM: ['bedroom', 'living'],
  HOUSE: ['compound', 'living', 'bedroom'],
  GROUND_PLUS: ['compound', 'living', 'bedroom'],
} as const;

const DESCRIPTIONS: Record<string, string[]> = {
  APARTMENT: [
    'Bright apartment with tiled floors, fitted kitchen and hot water. Water tank and building generator. Close to shops and taxi line.',
    'Newly finished apartment, ceramic floors, modern bathroom, balcony with city view. Building has standby generator and guard.',
    'Spacious apartment near the main road. Own electric meter, reliable water with reserve tank, secure parking inside compound.',
  ],
  CONDOMINIUM: [
    'Condominium unit, well maintained, water mostly reliable with shared tank. Quiet block, close to the site market and school.',
    'Clean condo unit with new paint. Kitchen cabinets fitted, bedroom with built-in closet. Ground floor, easy access.',
    'Condo with balcony, good light, active residents committee. Near main gate and bus stop.',
  ],
  STUDIO: [
    'Compact studio ideal for a single professional. Private bathroom and kitchenette, water tank in building.',
    'Furnished studio with bed, sofa and kitchen basics. Wifi available in building. Ready to move in.',
  ],
  ROOM: [
    'Private room in a shared compound, shared bathroom and kitchen. Quiet family compound, water available most days.',
    'Service room with private entrance inside compound. Suitable for a single person or student.',
  ],
  HOUSE: [
    'Private house in a walled compound with garden space and parking. Own meter, water tank, guard dog friendly area.',
    'Well kept house with living room, separate kitchen and veranda. Quiet neighborhood close to church and school.',
  ],
  GROUND_PLUS: [
    'G+1 house in a gated compound, tiled throughout, separate service quarter, parking for two cars.',
    'New G+2 with modern finishing, roof water tank, backup line for power, family-friendly street.',
  ],
};

// Demo phone numbers are built from a counter in a zero-filled range, so no
// number in the seed can belong to a real person.
const demoPhone = (n: number) => `+2519${String(n).padStart(8, '0')}`;

const USERS = [
  { name: 'Abebe Tadesse', phone: demoPhone(1), telegramUsername: 'abebe_homes', verified: true, broker: true },
  { name: 'Hana Girma', phone: demoPhone(2), telegramUsername: 'hana_g', verified: true, broker: false },
  { name: 'Mulugeta Bekele', phone: demoPhone(3), telegramUsername: 'mulu_bet', verified: true, broker: true },
  { name: 'Sara Tesfaye', phone: demoPhone(4), telegramUsername: null, verified: false, broker: false },
  { name: 'Dawit Alemu', phone: demoPhone(5), telegramUsername: 'dawit_rentals', verified: true, broker: true },
  { name: 'Meron Haile', phone: demoPhone(6), telegramUsername: 'meronh', verified: true, broker: false },
  { name: 'Yohannes Kebede', phone: demoPhone(7), telegramUsername: null, verified: false, broker: false },
  { name: 'Selam Assefa', phone: demoPhone(8), telegramUsername: 'selam_addis', verified: true, broker: false },
  { name: 'Biniam Getachew', phone: demoPhone(9), telegramUsername: 'binig', verified: false, broker: true },
  { name: 'Rahel Mengistu', phone: demoPhone(10), telegramUsername: 'rahel_m', verified: true, broker: false },
  { name: 'Kaleb Worku', phone: demoPhone(11), telegramUsername: null, verified: false, broker: false },
  { name: 'Tigist Demissie', phone: demoPhone(12), telegramUsername: 'tigist_homes', verified: true, broker: true },
];

const DAY = 24 * 60 * 60 * 1000;

// Core seed: the admin account, driven by env so no credential ever lives in
// the repo. Upsert keeps it idempotent; rerunning after changing the env vars
// rotates the password.
async function seedAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log('Admin seed skipped: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to create one.');
    return;
  }
  if (password.length < 8) throw new Error('SEED_ADMIN_PASSWORD must be at least 8 characters.');
  const name = process.env.SEED_ADMIN_NAME ?? 'Admin';
  const passwordHash = await bcrypt.hash(password, 10);
  const admin = await prisma.user.upsert({
    where: { email },
    create: { email, name, passwordHash, role: 'ADMIN', verifiedAt: new Date() },
    update: { passwordHash, role: 'ADMIN' },
  });
  console.log(`Admin ready: ${admin.email} (role ${admin.role})`);
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return 'unknown';
  }
}

async function seedDemo() {
  const host = hostOf(DATABASE_URL);
  const local = host === 'localhost' || host === '127.0.0.1';
  if (!local && !YES) {
    console.error(`Refusing to wipe demo data on remote host "${host}". Re-run with --yes if you mean it.`);
    process.exit(1);
  }
  console.log(`Seeding demo data into ${host}...`);

  // Remove previous demo users; cascades take their listings, images,
  // favorites and reports along. Everything else is left untouched.
  await prisma.user.deleteMany({ where: { phone: { in: USERS.map((u) => u.phone) } } });

  const users = [];
  for (const u of USERS) {
    users.push(
      await prisma.user.create({
        data: {
          name: u.name,
          phone: u.phone,
          telegramUsername: u.telegramUsername,
          verifiedAt: u.verified ? new Date(Date.now() - intBetween(30, 200) * DAY) : null,
        },
      })
    );
  }
  const brokers = users.filter((_, i) => USERS[i].broker);
  const owners = users.filter((_, i) => !USERS[i].broker);

  const TOTAL = 64;
  let created = 0;
  for (let i = 0; i < TOTAL; i++) {
    const hood = pick(HOODS);
    const type = pick(hood.kinds);
    const bedrooms = bedroomsFor(type);
    const price = Math.round((basePrice(type, bedrooms) * hood.mult) / 100) * 100;
    // Brokers post ~60% of inventory
    const user = rand() < 0.6 ? pick(brokers) : pick(owners);
    const userMeta = USERS[users.indexOf(user)];
    const createdAt = new Date(Date.now() - between(0.2, 21) * DAY);
    const status: ListingStatus =
      i % 16 === 15 ? 'RENTED' : i % 16 === 14 ? 'EXPIRED' : 'ACTIVE';
    const furnished = type === 'STUDIO' ? rand() < 0.6 : rand() < 0.25;
    const modern = type === 'APARTMENT' || type === 'GROUND_PLUS';

    const listing = await prisma.listing.create({
      data: {
        status,
        propertyType: type,
        description: pick(DESCRIPTIONS[type]),
        priceEtb: price,
        advanceMonths: rand() < 0.75 ? 2 : 1,
        bedrooms,
        bathrooms: bedrooms >= 3 ? 2 : 1,
        areaSqm: type === 'ROOM' ? intBetween(12, 20) : intBetween(35, 60) + bedrooms * intBetween(15, 30),
        furnished,
        waterTank: rand() < (modern ? 0.9 : 0.55),
        backupPower: rand() < (modern ? 0.55 : 0.15),
        parking: rand() < (type === 'ROOM' ? 0.1 : 0.6),
        guard: rand() < (modern ? 0.7 : 0.35),
        ownMeter: rand() < (type === 'ROOM' ? 0.15 : 0.75),
        subcity: hood.subcity,
        neighborhood: hood.name,
        lat: hood.lat + between(-0.006, 0.006),
        lng: hood.lng + between(-0.006, 0.006),
        locationPrecision: rand() < 0.3 ? 'EXACT' : 'APPROXIMATE',
        contactPhone: user.phone!,
        telegramContact: userMeta.telegramUsername,
        viewCount: intBetween(5, 320),
        contactCount: intBetween(0, 40),
        // Rented somewhere between posting and now
        rentedAt:
          status === 'RENTED'
            ? new Date(createdAt.getTime() + between(0.1, 0.9) * (Date.now() - createdAt.getTime()))
            : null,
        createdAt,
        expiresAt: new Date(createdAt.getTime() + 30 * DAY),
        ownerId: user.id,
        images: {
          create: IMG[type].map((tpl, order) => ({
            url: `/seed/${tpl}-${intBetween(0, 3)}.svg`,
            width: 800,
            height: 600,
            order,
          })),
        },
      },
    });
    if (listing) created++;
  }
  console.log(`Seeded ${users.length} demo users, ${created} demo listings.`);
}

async function main() {
  await seedAdmin();
  if (DEMO) await seedDemo();
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
