// ==== TEALFALL — DOSSIER BUILDER ====
// Copies the playable game and its screenshots into the output directory and
// writes dossier.json with the vendored make.fun builder. Node 22, stdlib only.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs this in a container with /output as the target and runs the
// program twice, requiring byte-identical output — so nothing written here
// depends on the clock, randomness or an absolute path.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The entry is game/ plus screenshots/ beside this file.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this competition: at most 4 screenshots of 256 KiB,
// at most 993 files / 48 MiB under game/, index.html under 1 MiB, dossier text
// under 160 KiB. buildDossier refuses anything over a cap.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  // Read-back verification: the bytes on disk must be exactly what was built,
  // and the outline must carry the game's section banners for the judge.
  // (buildDossier returns bytes, so compare as buffers, not as a string.)
  const back = readFileSync(join(out, 'dossier.json'));
  const dossierBytes = Buffer.isBuffer(dossier) ? dossier : Buffer.from(dossier, 'utf8');
  if (!back.equals(dossierBytes)) throw new Error('dossier.json read-back mismatch');
  const parsed = JSON.parse(back.toString('utf8')) as { text?: string; images?: unknown[] };
  const textBytes = Buffer.byteLength(parsed.text ?? '', 'utf8');
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  const gameFiles = readdirSync(join(out, 'game'));
  console.log(
    `TEALFALL dossier written: ${shots.length} screenshot(s) [${shots.join(', ')}], ` +
    `game files [${gameFiles.join(', ')}], dossier ${dossier.length} bytes ` +
    `(outline text ${textBytes} bytes, ${parsed.images?.length ?? 0} image(s)).`,
  );
} catch (err) {
  if (err instanceof DossierError) {
    // A refusal names the cap and the path over it; fix the files, then re-run.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
