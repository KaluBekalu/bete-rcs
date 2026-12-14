// Promote a user to admin by phone: npx tsx scripts/make-admin.ts +2519XXXXXXXX
import 'dotenv/config';
import { PrismaClient } from '../lib/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const phone = process.argv[2]?.replace(/^0/, '+251');
if (!phone) {
  console.error('Usage: npx tsx scripts/make-admin.ts <phone>');
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

prisma.user
  .update({ where: { phone }, data: { role: 'ADMIN' } })
  .then((u) => console.log(`✔ ${u.name} (${u.phone}) is now ADMIN`))
  .catch(() => {
    console.error(`No user with phone ${phone}. They must sign in once first.`);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
