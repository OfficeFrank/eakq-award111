import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { normalizeCountdown } from './countdown.mjs';

function localPath() {
  return path.join(process.cwd(), 'local-data', 'results-countdown.json');
}

export async function readLocalCountdown(file = localPath()) {
  try {
    const data = JSON.parse(await readFile(/* turbopackIgnore: true */ file, 'utf8'));
    return normalizeCountdown(data.resultsAnnouncementAt ?? null);
  } catch (error) {
    if (error?.code === 'ENOENT' || error instanceof SyntaxError) return null;
    throw error;
  }
}

export async function writeLocalCountdown(value, file = localPath()) {
  const resultsAnnouncementAt = normalizeCountdown(value);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify({ resultsAnnouncementAt }, null, 2) + '\n', 'utf8');
  return resultsAnnouncementAt;
}

