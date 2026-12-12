// main.ts — TIDELEDGER entry program (Node 22+, standard library only).
// The game is the static site in game/ (index.html + ES modules under
// game/src/, no network, no dependencies). This program hands it in: it
// copies game/ and screenshots/ beside this file into the output directory
// (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes dossier.json
// there with the vendored make.fun library, so the judge reads exactly the
// files in this repo. Deterministic: same inputs, byte-identical output.
//
// Play locally:  python3 -m http.server -d game 8080
// Hand in locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail early with a readable message instead of a stack trace when the
// entry is incomplete (game/ or screenshots/ missing beside main.ts).
for (const dir of ['game', 'screenshots']) {
  if (!existsSync(join(here, dir))) {
    console.error(`main.ts: ${dir}/ is missing beside main.ts — nothing handed in.`);
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's caps for this bounty: dossier text budget, at most 4
// screenshots of at most 256 KiB each, and the game/ tree limits.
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
  console.log(`main.ts: dossier.json written (${dossier.length} bytes) to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
