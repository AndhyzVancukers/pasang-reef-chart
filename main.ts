// PASANG — Chart the Drowned Reef (Node 22, standard library only).
//
// The game itself is the static site under game/: a hermit crab charts
// three coral mazes in the browser, gathering tide pearls and dodging
// jelly sentries on the way to the moon gate. This program hands the
// entry in: it copies game/ and screenshots/ beside this file into the
// output directory and writes dossier.json there with the vendored
// make.fun library, so the judge reads the same summary we ship.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const TITLE = 'PASANG — Chart the Drowned Reef';

// The caps the scorer enforces: at most 4 screenshots of 256 KiB each,
// a game tree within 993 entries and 48 MiB, paths within 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const source = join(here, name);
  if (!existsSync(source)) {
    throw new Error(`${TITLE}: ${name}/ is missing beside main.ts`);
  }
  cpSync(source, join(out, name), { recursive: true });
}

function handIn(): void {
  if (!existsSync(join(here, 'game', 'index.html'))) {
    throw new Error(`${TITLE}: game/index.html is missing — nothing to hand in`);
  }
  mkdirSync(out, { recursive: true });
  copyTree('game');
  copyTree('screenshots');
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`${TITLE}: game/, screenshots/ and dossier.json written to ${out}`);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`${TITLE}: dossier refused — ${err.message}`);
  } else {
    console.error(err);
  }
  process.exitCode = 1;
}
