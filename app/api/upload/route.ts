import { NextRequest, NextResponse } from 'next/server';
import { createHash, randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { getSessionUser } from '@/lib/auth/session';
import { storage } from '@/lib/storage';
import { rateLimit } from '@/lib/ratelimit';

const MAX_BYTES = 12 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!rateLimit(`upload:${user.id}`, 40, 60 * 60_000)) {
    return NextResponse.json({ error: 'rate limited' }, { status: 429 });
  }

  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'no file' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'too large' }, { status: 413 });

  const input = Buffer.from(await file.arrayBuffer());
  const hash = createHash('sha256').update(input).digest('hex').slice(0, 16);
  const id = randomUUID().slice(0, 8);

  const base = sharp(input, { failOn: 'none' }).rotate();
  const [full, thumb] = await Promise.all([
    base.clone().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer({ resolveWithObject: true }),
    base.clone().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 70 }).toBuffer({ resolveWithObject: true }),
  ]);

  const [url, thumbUrl] = await Promise.all([
    storage.save(full.data, `${id}-${hash}.webp`, 'image/webp'),
    storage.save(thumb.data, `${id}-${hash}-t.webp`, 'image/webp'),
  ]);

  return NextResponse.json({
    url,
    thumbUrl,
    width: full.info.width,
    height: full.info.height,
    hash,
  });
}
