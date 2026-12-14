import 'server-only';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export interface Storage {
  // Persists a file and returns its public URL.
  save(buffer: Buffer, key: string, contentType: string): Promise<string>;
}

// Dev storage: writes under public/uploads. Production swaps in an
// S3-compatible implementation (Fly Tigris) behind the same interface.
class DiskStorage implements Storage {
  private dir = join(process.cwd(), 'public', 'uploads');

  async save(buffer: Buffer, key: string): Promise<string> {
    await mkdir(this.dir, { recursive: true });
    await writeFile(join(this.dir, key), buffer);
    return `/uploads/${key}`;
  }
}

export const storage: Storage = new DiskStorage();
