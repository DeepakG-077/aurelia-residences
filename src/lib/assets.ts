import fs from 'node:fs';
import path from 'node:path';

/** Server-side helper listing all image/video files present in public/assets/. */
export function listPublicAssets(): string[] {
  try {
    const assetsDir = path.join(process.cwd(), 'public', 'assets');
    if (!fs.existsSync(assetsDir)) return [];
    return fs
      .readdirSync(assetsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}
