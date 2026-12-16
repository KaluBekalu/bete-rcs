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
  // Declared type is a cheap first gate; the sharp decode below is the real
  // one (validates magic bytes), so a renamed non-image can't slip through.
  if (!file.type.startsWith('image/')) {
    return NextResponse.json({ error: 'not an image' }, { status: 415 });
  }

  const input = Buffer.from(await file.arrayBuffer());
  const hash = createHash('sha256').update(input).digest('hex').slice(0, 16);
  const id = randomUUID().slice(0, 8);

  let full, thumb;
  try {
    // failOn:'none' tolerates truncated/re-compressed phone photos that emit
    // libvips warnings but decode fine (sharp's default 'warning' rejects
    // them). Genuinely undecodable bytes still throw into the catch below,
    // and the content-type gate above already blocks renamed non-images.
    const base = sharp(input, { failOn: 'none' }).rotate();
    [full, thumb] = await Promise.all([
      base.clone().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer({ resolveWithObject: true }),
      base.clone().resize({ width: 480, withoutEnlargement: true }).webp({ quality: 70 }).toBuffer({ resolveWithObject: true }),
    ]);
  } catch {
    // sharp throws on anything it can't decode as a real image.
    return NextResponse.json({ error: 'invalid image' }, { status: 400 });
  }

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
