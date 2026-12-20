import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';

const packageMetadataSchema = z.object({ version: z.string() });

let cached: string | undefined;

/** The HomeDash release version from the repository-root package.json. */
export function getAppVersion(): string {
  if (cached) return cached;
  try {
    const raw: unknown = JSON.parse(
      readFileSync(resolve(__dirname, '../../../package.json'), 'utf-8'),
    );
    const result = packageMetadataSchema.safeParse(raw);
    cached = result.success ? result.data.version : '0.0.0';
  } catch {
    cached = '0.0.0';
  }
  return cached;
}
