import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
  console.log('dossier.json successfully written to', out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, 'game', caps, err));
  process.exit(1);
}

// Helper functions for refusalReport (from starter kit)
function isDirectory(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function listing(dir: string, rel: string): { name: string; isFile(): boolean; isDirectory(): boolean }[] {
  try {
    return readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

function n(num: number): string {
  return num.toLocaleString('en-US');
}

function dossierRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const found: string[] = [];
  const maxTreeBytes = caps.game_max_bytes ?? 50331648;
  const maxEntries = caps.game_max_files ?? 993;
  const maxPathBytes = caps.game_path_max_bytes ?? 1000;
  const gameDir = join(dir, root);

  if (!isDirectory(gameDir)) {
    found.push(`dossier: ${root}/ is missing or not a directory (the static files of your game must live under ${root}/, with ${root}/index.html at its root)`);
    return found;
  }

  const files: { path: string; bytes: number }[] = [];
  const directories: string[] = [];
  const under = new Map<string, number>();
  const longPaths: string[] = [];
  let entries = 0;

  function walk(sub: string) {
    for (const entry of listing(join(gameDir, sub), sub)) {
      entries++;
      const rel = sub === '' ? entry.name : `${sub}/${entry.name}`;
      if (rel.length > maxPathBytes) longPaths.push(rel);
      const top = rel.split('/')[0]!;
      under.set(top, (under.get(top) ?? 0) + 1);

      if (entry.isDirectory()) {
        directories.push(rel);
        walk(rel);
      } else if (entry.isFile()) {
        try {
          const size = lstatSync(join(gameDir, rel)).size;
          files.push({ path: rel, bytes: size });
        } catch {
          files.push({ path: rel, bytes: 0 });
        }
      }
    }
  }
  walk('');

  if (longPaths.length > 0) {
    found.push(`dossier cap: ... and ${n(longPaths.length - 5)} more paths under ${root}/ over ${n(maxPathBytes)} bytes`);
  }
  if (entries > maxEntries) {
    found.push(`dossier cap: ${root}/ has ${n(entries)} files and directories (max ${n(maxEntries)})`);
  }
  const total = files.reduce((sum, f) => sum + f.bytes, 0);
  if (total > maxTreeBytes) {
    found.push(`dossier cap: ${root}/'s files come to ${n(total)} bytes (max ${n(maxTreeBytes)})`);
  }
  const index = files.find((f) => f.path === 'index.html');
  if (directories.includes('index.html')) found.push(`dossier: ${root}/index.html is a directory, not the page`);
  else if (index === undefined) found.push(`dossier: ${root}/index.html is missing`);
  else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: ${root}/index.html is ${n(index.bytes)} bytes`);

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDirectory(shotsDir)) found.push('dossier: screenshots/ is missing or not a directory');
  else {
    const shots = listing(shotsDir, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)})`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) found.push(`dossier: screenshots/${name}: invalid name`);
      const bytes = lstatSync(path).size;
      if (bytes > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }
  return found;
}

function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir, root, caps);
  } catch {}
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
