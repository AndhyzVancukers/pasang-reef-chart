// PASANG — game state and rules. A hermit crab charts three drowned
// reefs: gather the tide pearls, mind the jelly sentries, and slip
// through the moon gate before the par time runs out.

import {
  carveMaze, distanceField, findPath, makeRng, neighbours, parForRoute, placePearls,
} from './maze.js';
import { boardOrigin, drawGame, VIEW } from './render.js';
import {
  bumpSound, gateSound, hintSound, isMuted, pearlSound, setMuted,
  stingSound, tapSound, winSound,
} from './audio.js';

const LEVELS = [
  { name: 'Karang Senja', cols: 21, rows: 13, jellies: 2, seed: 1207 },
  { name: 'Teluk Bulan', cols: 25, rows: 15, jellies: 3, seed: 3313 },
  { name: 'Arsip Pasang', cols: 29, rows: 17, jellies: 4, seed: 9021 },
];

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const seedShift = Number(params.get('seed') || 0);

const state = {
  phase: 'title',
  levelIndex: 0,
  levelCount: LEVELS.length,
  levelName: '',
  maze: null,
  exit: null,
  pearls: [],
  pearlsHeld: 0,
  jellies: [],
  explored: new Set(),
  player: { cell: null, px: 0, py: 0, facing: { x: 1, y: 0 } },
  queue: [],
  clickPath: [],
  hintPath: [],
  hintUntil: 0,
  elapsed: 0,
  par: 0,
  steps: 0,
  stings: 0,
  hintsUsed: 0,
  stars: 0,
  best: null,
  message: '',
  messageUntil: 0,
  flashUntil: 0,
  invulnerableUntil: 0,
  startedAt: 0,
  penalty: 0,
};

function bestKey() {
  return `pasang-best-${state.levelIndex}`;
}

function loadBest() {
  try {
    const raw = localStorage.getItem(bestKey());
    state.best = raw ? Number(raw) : null;
  } catch {
    state.best = null;
  }
}

function saveBest() {
  if (state.best !== null && state.best <= state.elapsed) return;
  state.best = Math.round(state.elapsed);
  try {
    localStorage.setItem(bestKey(), String(state.best));
  } catch {
    // A chart kept only in memory is still a chart.
  }
}

function say(message, now) {
  state.message = message;
  state.messageUntil = now + 2600;
}

function exploreAround(cell) {
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (dx * dx + dy * dy > 6) continue;
      const near = state.maze.at(cell.x + dx, cell.y + dy);
      if (near) state.explored.add(near);
    }
  }
}

function startLevel(index, now) {
  const level = LEVELS[index];
  state.levelIndex = index;
  state.levelName = level.name;
  state.maze = carveMaze(level.cols, level.rows, level.seed + seedShift * 101);
  const start = state.maze.at(0, level.rows - 1);
  state.exit = state.maze.at(level.cols - 1, 0);
  const pearlCells = placePearls(
    state.maze, start, state.exit, 3, level.seed + seedShift,
  );
  state.pearls = pearlCells.map((cell) => ({ cell, taken: false }));
  state.pearlsHeld = 0;
  state.par = parForRoute(state.maze, start, pearlCells, state.exit);
  state.player = { cell: start, px: start.x, py: start.y, facing: { x: 1, y: 0 } };
  state.queue = [];
  state.clickPath = [];
  state.hintPath = [];
  state.explored = new Set();
  exploreAround(start);
  exploreAround(state.exit);
  state.elapsed = 0;
  state.penalty = 0;
  state.steps = 0;
  state.stings = 0;
  state.hintsUsed = 0;
  state.startedAt = now;
  state.phase = 'playing';
  loadBest();

  // Jelly sentries drift in from far water, never on top of the crab.
  const rng = makeRng(level.seed * 31 + 7);
  const fromStart = distanceField(state.maze, start);
  const far = state.maze.cells
    .filter((c) => fromStart[c.y * level.cols + c.x] > level.cols * 0.7)
    .sort(() => rng() - 0.5);
  state.jellies = far.slice(0, level.jellies).map((cell, i) => ({
    cell, px: cell.x, py: cell.y, seed: i + 1, nextMoveAt: now + 900 + i * 420,
  }));
  say(`${level.name}: find 3 tide pearls.`, now);
}

function movePlayerTo(cell, now) {
  const from = state.player.cell;
  state.player.facing = { x: cell.x - from.x, y: cell.y - from.y };
  state.player.cell = cell;
  state.steps++;
  exploreAround(cell);
  tapSound();
  const pearl = state.pearls.find((p) => !p.taken && p.cell === cell);
  if (pearl) {
    pearl.taken = true;
    state.pearlsHeld++;
    pearlSound(state.pearlsHeld - 1);
    if (state.pearlsHeld >= state.pearls.length) {
      gateSound();
      say('The moon gate stands open — run!', now);
    } else {
      say(`Tide pearl ${state.pearlsHeld} of ${state.pearls.length}.`, now);
    }
  }
  if (cell === state.exit) {
    if (state.pearlsHeld >= state.pearls.length) {
      winLevel(now);
    } else {
      say('The gate is sealed. The pearls are its key.', now);
      bumpSound();
    }
  }
}

function winLevel(now) {
  state.phase = 'won';
  state.elapsed = (now - state.startedAt) / 1000 + state.penalty;
  state.stars = state.elapsed <= state.par ? 3 : state.elapsed <= state.par * 1.45 ? 2 : 1;
  saveBest();
  winSound();
}

function tryStep(dx, dy, now) {
  if (state.phase !== 'playing') return;
  const cell = state.player.cell;
  const wall = dx === 1 ? 'e' : dx === -1 ? 'w' : dy === 1 ? 's' : 'n';
  state.player.facing = { x: dx, y: dy };
  if (cell.walls[wall]) {
    bumpSound();
    return;
  }
  const next = state.maze.at(cell.x + dx, cell.y + dy);
  if (next) {
    state.clickPath = [];
    movePlayerTo(next, now);
  }
}

function chartCourse(target) {
  if (state.phase !== 'playing' || !target) return;
  const path = findPath(state.maze, state.player.cell, target);
  state.clickPath = path.slice(1);
}

function askHint(now) {
  if (state.phase !== 'playing') return;
  const target = state.pearlsHeld >= state.pearls.length
    ? state.exit
    : state.pearls.filter((p) => !p.taken)
      .sort((a, b) => findPath(state.maze, state.player.cell, a.cell).length
        - findPath(state.maze, state.player.cell, b.cell).length)[0].cell;
  state.hintPath = findPath(state.maze, state.player.cell, target);
  state.hintUntil = now + 4200;
  state.hintsUsed++;
  state.penalty += 3;
  hintSound();
  say('The current shows the way (+3s).', now);
}

function moveJellies(now) {
  for (const jelly of state.jellies) {
    if (now < jelly.nextMoveAt) continue;
    jelly.nextMoveAt = now + 520;
    const dist = distanceField(state.maze, state.player.cell);
    const here = dist[jelly.cell.y * state.maze.cols + jelly.cell.x];
    const options = neighbours(state.maze, jelly.cell);
    if (options.length === 0) continue;
    let next;
    if (here >= 0 && here <= 7) {
      // Close enough to smell the shell: hunt, but never perfectly.
      const ranked = options
        .map((c) => ({ c, d: dist[c.y * state.maze.cols + c.x] }))
        .sort((a, b) => a.d - b.d);
      next = ranked[Math.random() < 0.78 ? 0 : Math.min(1, ranked.length - 1)].c;
    } else {
      next = options[Math.floor(Math.random() * options.length)];
    }
    jelly.cell = next;
    if (next === state.player.cell && now >= state.invulnerableUntil) {
      state.stings++;
      state.penalty += 5;
      state.flashUntil = now + 260;
      state.invulnerableUntil = now + 2200;
      stingSound();
      say('Stung! The tide takes 5 seconds.', now);
      // The jelly recoils to far water so one sting never chains.
      const far = state.maze.cells
        .filter((c) => dist[c.y * state.maze.cols + c.x] > 12);
      if (far.length > 0) {
        jelly.cell = far[Math.floor(Math.random() * far.length)];
        jelly.px = jelly.cell.x;
        jelly.py = jelly.cell.y;
      }
    }
  }
}

function easeToward(body, dt, speed) {
  const dx = body.cell.x - body.px;
  const dy = body.cell.y - body.py;
  const step = Math.min(1, dt * speed);
  body.px += dx * step;
  body.py += dy * step;
  if (Math.abs(dx) < 0.01) body.px = body.cell.x;
  if (Math.abs(dy) < 0.01) body.py = body.cell.y;
}

let lastFrame = performance.now();
let lastClickStep = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state.phase === 'playing') {
    state.elapsed = (now - state.startedAt) / 1000 + state.penalty;
    if (state.clickPath.length > 0 && now - lastClickStep > 150) {
      lastClickStep = now;
      movePlayerTo(state.clickPath.shift(), now);
    }
    moveJellies(now);
  }
  easeToward(state.player, dt, 11);
  for (const jelly of state.jellies) easeToward(jelly, dt, 5.5);
  drawGame(ctx, state, now);
  requestAnimationFrame(frame);
}

function advance(now) {
  if (state.phase === 'title') {
    startLevel(0, now);
  } else if (state.phase === 'paused') {
    state.startedAt += now - state.pausedAt;
    state.phase = 'playing';
  } else if (state.phase === 'won') {
    startLevel((state.levelIndex + 1) % LEVELS.length, now);
  }
}

window.addEventListener('keydown', (event) => {
  const now = performance.now();
  const key = event.key.toLowerCase();
  const moves = {
    arrowup: [0, -1], w: [0, -1],
    arrowdown: [0, 1], s: [0, 1],
    arrowleft: [-1, 0], a: [-1, 0],
    arrowright: [1, 0], d: [1, 0],
  };
  if (moves[key]) {
    event.preventDefault();
    if (state.phase === 'title') advance(now);
    else tryStep(moves[key][0], moves[key][1], now);
  } else if (key === 'enter' || key === ' ') {
    event.preventDefault();
    advance(now);
  } else if (key === 'h') {
    askHint(now);
  } else if (key === 'p') {
    if (state.phase === 'playing') {
      state.phase = 'paused';
      state.pausedAt = now;
    } else if (state.phase === 'paused') {
      advance(now);
    }
  } else if (key === 'r' && state.phase !== 'title') {
    startLevel(state.levelIndex, now);
  } else if (key === 'm') {
    setMuted(!isMuted());
    say(isMuted() ? 'Sound off.' : 'Sound on.', now);
  }
});

canvas.addEventListener('pointerdown', (event) => {
  const now = performance.now();
  if (state.phase !== 'playing') {
    advance(now);
    return;
  }
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
  const y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
  const origin = boardOrigin(state.maze);
  const cellX = Math.floor((x - origin.x) / origin.size);
  const cellY = Math.floor((y - origin.y) / origin.size);
  chartCourse(state.maze.at(cellX, cellY));
});

// Screenshot staging: ?shot=cover|title|deep|won renders a real moment of
// the game (same code, same maze) with the run already under way.
function stageShot(now) {
  startLevel(shotMode === 'deep' ? 1 : 0, now);
  if (shotMode === 'title') {
    state.phase = 'title';
    return;
  }
  const route = findPath(state.maze, state.player.cell, state.pearls[0].cell);
  const walk = shotMode === 'won' ? route : route.slice(0, Math.floor(route.length * 0.72));
  for (const cell of walk.slice(1)) {
    state.player.cell = cell;
    state.steps++;
    exploreAround(cell);
  }
  state.player.px = state.player.cell.x;
  state.player.py = state.player.cell.y;
  // Chart a believable swathe of reef around the route already swum.
  for (const cell of route) exploreAround(cell);
  state.pearls[0].taken = true;
  state.pearls[1].taken = shotMode !== 'cover';
  state.pearlsHeld = shotMode === 'cover' ? 1 : 2;
  state.elapsed = shotMode === 'deep' ? 47 : 54;
  state.startedAt = now - (state.elapsed - state.penalty) * 1000;
  state.steps = shotMode === 'deep' ? 91 : 68;
  state.message = '';
  if (shotMode === 'won') {
    state.pearls.forEach((p) => { p.taken = true; });
    state.pearlsHeld = 3;
    state.player.cell = state.exit;
    state.player.px = state.exit.x;
    state.player.py = state.exit.y;
    exploreAround(state.exit);
    state.elapsed = Math.round(state.par * 0.92);
    winLevel(now);
  }
}

const bootNow = performance.now();
startLevel(0, bootNow);
state.phase = 'title';
if (shotMode) stageShot(bootNow);
requestAnimationFrame(frame);
