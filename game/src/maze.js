// PASANG — maze generation, seeded randomness and pathfinding.
// The reef is carved by a recursive backtracker, then a few walls are
// braided open so a wrong turn costs time instead of ending the run.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export const DIRS = [
  { x: 1, y: 0, wall: 'e', opposite: 'w' },
  { x: -1, y: 0, wall: 'w', opposite: 'e' },
  { x: 0, y: 1, wall: 's', opposite: 'n' },
  { x: 0, y: -1, wall: 'n', opposite: 's' },
];

export function carveMaze(cols, rows, seed) {
  const rng = makeRng(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({
        x, y,
        walls: { n: true, s: true, e: true, w: true },
        visited: false,
        coral: rng(),
        sand: rng(),
      });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows) ? null : cells[y * cols + x];
  const stack = [at(0, rows - 1)];
  stack[0].visited = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ d, cell: at(current.x + d.x, current.y + d.y) }))
      .filter((o) => o.cell && !o.cell.visited);
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = options[Math.floor(rng() * options.length)];
    current.walls[pick.d.wall] = false;
    pick.cell.walls[pick.d.opposite] = false;
    pick.cell.visited = true;
    stack.push(pick.cell);
  }
  // Braid: knock through roughly one wall in nine so the reef has loops,
  // shortcuts and escape routes from the jelly sentries.
  for (const cell of cells) {
    if (rng() > 0.11) continue;
    const closed = DIRS.filter((d) => cell.walls[d.wall] && at(cell.x + d.x, cell.y + d.y));
    if (closed.length === 0) continue;
    const d = closed[Math.floor(rng() * closed.length)];
    cell.walls[d.wall] = false;
    at(cell.x + d.x, cell.y + d.y).walls[d.opposite] = false;
  }
  return { cols, rows, cells, at };
}

export function neighbours(maze, cell) {
  const open = [];
  for (const d of DIRS) {
    if (cell.walls[d.wall]) continue;
    const next = maze.at(cell.x + d.x, cell.y + d.y);
    if (next) open.push(next);
  }
  return open;
}

// Breadth-first distances from one cell; -1 where the reef never reaches.
export function distanceField(maze, from) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [from];
  dist[from.y * maze.cols + from.x] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    const d = dist[cell.y * maze.cols + cell.x];
    for (const next of neighbours(maze, cell)) {
      const i = next.y * maze.cols + next.x;
      if (dist[i] === -1) {
        dist[i] = d + 1;
        queue.push(next);
      }
    }
  }
  return dist;
}

// Shortest open-water route between two cells, inclusive of both ends.
export function findPath(maze, from, to) {
  if (from === to) return [from];
  const prev = new Map([[from, null]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    for (const next of neighbours(maze, cell)) {
      if (prev.has(next)) continue;
      prev.set(next, cell);
      if (next === to) {
        const path = [to];
        let cursor = cell;
        while (cursor) {
          path.unshift(cursor);
          cursor = prev.get(cursor);
        }
        return path;
      }
      queue.push(next);
    }
  }
  return [];
}

// The three tide pearls sit in far corners of the reef, so collecting them
// forces a real chart of the maze instead of one lucky corridor.
export function placePearls(maze, start, exit, count, seed) {
  const rng = makeRng(seed * 7919 + 13);
  const fromStart = distanceField(maze, start);
  const ranked = maze.cells
    .filter((c) => c !== start && c !== exit)
    .map((c) => ({ cell: c, far: fromStart[c.y * maze.cols + c.x] + rng() * 6 }))
    .sort((a, b) => b.far - a.far);
  const pearls = [];
  for (const entry of ranked) {
    if (pearls.length >= count) break;
    const crowded = pearls.some(
      (p) => Math.abs(p.x - entry.cell.x) + Math.abs(p.y - entry.cell.y) < 6,
    );
    if (!crowded) pearls.push(entry.cell);
  }
  return pearls;
}

// Par is the honest route: start, every pearl in the best order, then the
// moon gate, with a margin for the tide. Shown before the run begins.
export function parForRoute(maze, start, pearls, exit) {
  const stops = [start, ...pearls, exit];
  const fields = stops.map((s) => distanceField(maze, s));
  const dist = (a, b) => fields[a][stops[b].y * maze.cols + stops[b].x];
  const orders = permutations(pearls.map((_, i) => i + 1));
  let best = Infinity;
  for (const order of orders) {
    const route = [0, ...order, stops.length - 1];
    let total = 0;
    for (let i = 1; i < route.length; i++) total += dist(route[i - 1], route[i]);
    if (total < best) best = total;
  }
  return Math.round(best * 0.42 + 18);
}

function permutations(items) {
  if (items.length <= 1) return [items];
  const out = [];
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const tail of permutations(rest)) out.push([items[i], ...tail]);
  }
  return out;
}
