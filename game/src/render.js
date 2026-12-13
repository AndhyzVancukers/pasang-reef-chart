// PASANG — all drawing. A dusk reef: coral walls on wet sand, a hermit
// crab with a borrowed shell, tide pearls, jelly sentries and a chart
// on the right that fills in as the crab explores.

export const VIEW = { width: 1280, height: 720 };
export const BOARD = { x: 34, y: 96, width: 852, height: 588 };
export const PANEL = { x: 910, y: 96, width: 336, height: 588 };

const INK = '#eaf6f2';
const DIM = '#9fc4bd';
const GOLD = '#ffd166';
const CORAL = '#ff7a66';
const CORAL_DARK = '#c94f42';
const TEAL = '#1d7a78';
const SAND = '#e8d8ae';
const SAND_DARK = '#cdb887';

export function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const mins = String(Math.floor(whole / 60)).padStart(2, '0');
  const secs = String(whole % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function cellSize(maze) {
  return Math.min(BOARD.width / maze.cols, BOARD.height / maze.rows);
}

export function boardOrigin(maze) {
  const size = cellSize(maze);
  return {
    size,
    x: BOARD.x + (BOARD.width - size * maze.cols) / 2,
    y: BOARD.y + (BOARD.height - size * maze.rows) / 2,
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSea(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#0b2e3d');
  grad.addColorStop(0.55, '#0e4250');
  grad.addColorStop(1, '#08222e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Slow god-rays from the surface and a field of drifting motes.
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#bfeee2';
  for (let i = 0; i < 5; i++) {
    const sway = Math.sin(time * 0.0004 + i * 1.7) * 26;
    ctx.beginPath();
    ctx.moveTo(120 + i * 270 + sway, 0);
    ctx.lineTo(230 + i * 270 + sway, 0);
    ctx.lineTo(90 + i * 270 - sway, VIEW.height);
    ctx.lineTo(-40 + i * 270 - sway, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(220,245,238,0.35)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % VIEW.width;
    const y = ((i * 97) + time * 0.012 * (1 + (i % 3))) % VIEW.height;
    ctx.beginPath();
    ctx.arc(x, VIEW.height - y, 1 + (i % 3) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHeader(ctx, state) {
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  ctx.font = '800 34px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('PASANG', 36, 38);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('chart the drowned reef · gather 3 tide pearls · reach the moon gate', 190, 40);

  const overPar = state.elapsed > state.par;
  ctx.textAlign = 'right';
  ctx.fillStyle = overPar ? CORAL : GOLD;
  ctx.font = '800 40px ui-monospace, monospace';
  ctx.fillText(formatTime(state.elapsed), 1244, 36);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(`par ${formatTime(state.par)} · ${state.steps} steps`, 1244, 68);
  ctx.textAlign = 'left';
  ctx.fillText(
    `${state.levelName} — reef ${state.levelIndex + 1} of ${state.levelCount}`,
    36, 70,
  );
}

function drawSand(ctx, state, origin) {
  const { maze } = state;
  const { size } = origin;
  for (const cell of maze.cells) {
    const x = origin.x + cell.x * size;
    const y = origin.y + cell.y * size;
    const seen = state.explored.has(cell);
    ctx.fillStyle = seen ? SAND : SAND_DARK;
    ctx.globalAlpha = seen ? 0.96 : 0.42;
    ctx.fillRect(x, y, size + 0.5, size + 0.5);
    // Shell flecks and ripple marks, fixed per cell so the sand is stable.
    ctx.globalAlpha = seen ? 0.35 : 0.14;
    ctx.fillStyle = '#a98f5f';
    const fx = x + size * (0.2 + cell.sand * 0.6);
    const fy = y + size * (0.25 + cell.coral * 0.55);
    ctx.beginPath();
    ctx.ellipse(fx, fy, size * 0.09, size * 0.045, cell.sand * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawCoralWalls(ctx, state, origin) {
  const { maze } = state;
  const { size } = origin;
  ctx.lineCap = 'round';
  for (const cell of maze.cells) {
    const x = origin.x + cell.x * size;
    const y = origin.y + cell.y * size;
    const seen = state.explored.has(cell);
    const segments = [];
    if (cell.walls.n) segments.push([x, y, x + size, y]);
    if (cell.walls.w) segments.push([x, y, x, y + size]);
    if (cell.x === maze.cols - 1 && cell.walls.e) segments.push([x + size, y, x + size, y + size]);
    if (cell.y === maze.rows - 1 && cell.walls.s) segments.push([x, y + size, x + size, y + size]);
    for (const [x1, y1, x2, y2] of segments) {
      ctx.globalAlpha = seen ? 1 : 0.55;
      ctx.strokeStyle = CORAL_DARK;
      ctx.lineWidth = size * 0.34;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.strokeStyle = CORAL;
      ctx.lineWidth = size * 0.22;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      // Coral polyps: pale dots along the wall, seeded by the cell.
      ctx.fillStyle = '#ffc4a3';
      const dots = 3;
      for (let i = 0; i < dots; i++) {
        const t = 0.2 + i * 0.3 + cell.coral * 0.08;
        ctx.beginPath();
        ctx.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, size * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalAlpha = 1;
}

function cellCentre(origin, cell) {
  return {
    x: origin.x + (cell.x + 0.5) * origin.size,
    y: origin.y + (cell.y + 0.5) * origin.size,
  };
}

function drawPearl(ctx, x, y, r, time, taken) {
  const bob = Math.sin(time * 0.004 + x) * r * 0.14;
  const glow = ctx.createRadialGradient(x, y + bob, 0, x, y + bob, r * 2.6);
  glow.addColorStop(0, taken ? 'rgba(255,209,102,0.10)' : 'rgba(255,209,102,0.55)');
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y + bob, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  const shell = ctx.createRadialGradient(x - r * 0.3, y + bob - r * 0.35, r * 0.1, x, y + bob, r);
  shell.addColorStop(0, '#fff8e6');
  shell.addColorStop(0.55, taken ? '#cbb98d' : '#ffe3a1');
  shell.addColorStop(1, taken ? '#8f7c52' : '#e0a83e');
  ctx.fillStyle = shell;
  ctx.beginPath();
  ctx.arc(x, y + bob, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x - r * 0.34, y + bob - r * 0.38, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawMoonGate(ctx, state, origin, time) {
  const c = cellCentre(origin, state.exit);
  const r = origin.size * 0.46;
  const open = state.pearlsHeld >= state.pearls.length;
  const pulse = 1 + Math.sin(time * 0.005) * 0.06;
  const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, r * 2.4);
  glow.addColorStop(0, open ? 'rgba(160,240,220,0.65)' : 'rgba(120,160,180,0.28)');
  glow.addColorStop(1, 'rgba(160,240,220,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(c.x, c.y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Two stone posts and a lintel; the moon disc brightens once it opens.
  ctx.fillStyle = open ? '#2e8f86' : '#41626b';
  roundRect(ctx, c.x - r, c.y - r * 0.2, r * 0.34, r * 1.25, r * 0.12);
  ctx.fill();
  roundRect(ctx, c.x + r * 0.66, c.y - r * 0.2, r * 0.34, r * 1.25, r * 0.12);
  ctx.fill();
  roundRect(ctx, c.x - r * 1.08, c.y - r * 0.62, r * 2.16, r * 0.4, r * 0.16);
  ctx.fill();
  ctx.fillStyle = open ? '#eafff6' : '#7d99a3';
  ctx.beginPath();
  ctx.arc(c.x, c.y - r * 0.95, r * 0.34 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = open ? TEAL : '#33525c';
  ctx.beginPath();
  ctx.arc(c.x + r * 0.14, c.y - r * 1.02, r * 0.28 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `800 ${Math.max(11, origin.size * 0.3)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = open ? '#0b3b38' : '#dceeea';
  ctx.fillText(open ? 'OPEN' : `${state.pearlsHeld}/${state.pearls.length}`, c.x, c.y + r * 0.55);
  ctx.textAlign = 'left';
}

function drawJelly(ctx, x, y, r, time, seed) {
  const sway = Math.sin(time * 0.004 + seed * 9) * r * 0.12;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.strokeStyle = 'rgba(255,158,196,0.85)';
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * r * 0.3, r * 0.25);
    ctx.quadraticCurveTo(
      i * r * 0.42 + Math.sin(time * 0.006 + i) * r * 0.18, r * 0.75,
      i * r * 0.3, r * 1.25,
    );
    ctx.stroke();
  }
  const dome = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
  dome.addColorStop(0, '#ffd7ea');
  dome.addColorStop(0.6, '#ff8fb8');
  dome.addColorStop(1, '#e7548c');
  ctx.fillStyle = dome;
  ctx.beginPath();
  ctx.arc(0, r * 0.28, r * 0.92, Math.PI, 0);
  ctx.quadraticCurveTo(r * 0.5, r * 0.55, 0, r * 0.42);
  ctx.quadraticCurveTo(-r * 0.5, r * 0.55, -r * 0.92, r * 0.28);
  ctx.fill();
  ctx.fillStyle = '#5c1030';
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.08, r * 0.09, 0, Math.PI * 2);
  ctx.arc(r * 0.3, -r * 0.08, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrab(ctx, x, y, r, facing, time, invulnerable) {
  ctx.save();
  ctx.translate(x, y);
  // A pale ring keeps the player readable at thumbnail size.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.18 + Math.sin(time * 0.006) * r * 0.05, 0, Math.PI * 2);
  ctx.stroke();
  if (invulnerable && Math.floor(time / 110) % 2 === 0) ctx.globalAlpha = 0.45;
  const scuttle = Math.sin(time * 0.02) * r * 0.06;
  // Legs first, three a side, always mid-scuttle.
  ctx.strokeStyle = '#d95f43';
  ctx.lineWidth = Math.max(2.4, r * 0.16);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const lift = Math.sin(time * 0.02 + i * 2.1 + side) * r * 0.12;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.55, r * (0.05 + i * 0.24));
      ctx.lineTo(side * r * 1.15, r * (0.32 + i * 0.3) + lift);
      ctx.stroke();
    }
  }
  // The borrowed shell: a spiral conch in sunset bands.
  const shell = ctx.createRadialGradient(-r * 0.3, -r * 0.45, r * 0.15, 0, -r * 0.1, r * 1.05);
  shell.addColorStop(0, '#ffe0b3');
  shell.addColorStop(0.5, '#f49c5a');
  shell.addColorStop(1, '#c85a35');
  ctx.fillStyle = shell;
  ctx.beginPath();
  ctx.arc(0, -r * 0.08 + scuttle * 0.3, r * 0.88, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,62,32,0.65)';
  ctx.lineWidth = Math.max(1.6, r * 0.09);
  for (const rr of [0.62, 0.42, 0.22]) {
    ctx.beginPath();
    ctx.arc(-r * 0.08, -r * 0.16, r * rr, Math.PI * 0.15, Math.PI * 1.75);
    ctx.stroke();
  }
  // Face and claws point the way the crab last moved.
  const fx = facing.x * r * 0.34;
  const fy = facing.y * r * 0.3;
  ctx.fillStyle = '#ffb08a';
  ctx.beginPath();
  ctx.ellipse(fx, r * 0.52 + fy, r * 0.52, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#e8704c';
    ctx.beginPath();
    ctx.ellipse(
      fx + side * r * 0.78, r * 0.62 + fy + Math.sin(time * 0.008 + side) * r * 0.05,
      r * 0.3, r * 0.22, side * 0.6, 0, Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.strokeStyle = '#8c3e20';
  ctx.lineWidth = Math.max(1.6, r * 0.08);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(fx + side * r * 0.2, r * 0.34 + fy);
    ctx.lineTo(fx + side * r * 0.26, r * 0.02 + fy);
    ctx.stroke();
    ctx.fillStyle = '#2b1608';
    ctx.beginPath();
    ctx.arc(fx + side * r * 0.27, fy - r * 0.02, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(fx + side * r * 0.23, fy - r * 0.06, r * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTrail(ctx, state, origin, time) {
  if (state.hintPath.length > 1 && time < state.hintUntil) {
    ctx.strokeStyle = 'rgba(255,209,102,0.9)';
    ctx.lineWidth = Math.max(3, origin.size * 0.12);
    ctx.setLineDash([origin.size * 0.28, origin.size * 0.2]);
    ctx.lineDashOffset = -time * 0.03;
    ctx.beginPath();
    state.hintPath.forEach((cell, i) => {
      const c = cellCentre(origin, cell);
      if (i === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (state.clickPath.length > 0) {
    ctx.fillStyle = 'rgba(234,246,242,0.75)';
    for (const cell of state.clickPath) {
      const c = cellCentre(origin, cell);
      ctx.beginPath();
      ctx.arc(c.x, c.y, origin.size * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPanel(ctx, state, time) {
  ctx.fillStyle = 'rgba(6,32,42,0.82)';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(159,196,189,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = GOLD;
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText('THE CHART', PANEL.x + 22, PANEL.y + 34);
  ctx.fillStyle = DIM;
  ctx.font = '600 13px system-ui, sans-serif';
  const pct = Math.round((state.explored.size / state.maze.cells.length) * 100);
  ctx.fillText(`fills as you explore — ${pct}% charted`, PANEL.x + 22, PANEL.y + 58);

  // Minimap: only charted water is inked in; the rest is blank parchment.
  const mapX = PANEL.x + 22;
  const mapY = PANEL.y + 76;
  const mapW = PANEL.width - 44;
  const mapH = 138;
  ctx.fillStyle = '#0d3542';
  roundRect(ctx, mapX, mapY, mapW, mapH, 10);
  ctx.fill();
  const cw = mapW / state.maze.cols;
  const ch = mapH / state.maze.rows;
  for (const cell of state.maze.cells) {
    if (!state.explored.has(cell)) continue;
    ctx.fillStyle = '#e8d8ae';
    ctx.fillRect(mapX + cell.x * cw, mapY + cell.y * ch, cw + 0.5, ch + 0.5);
  }
  ctx.strokeStyle = CORAL_DARK;
  ctx.lineWidth = 1.6;
  for (const cell of state.maze.cells) {
    if (!state.explored.has(cell)) continue;
    const x = mapX + cell.x * cw;
    const y = mapY + cell.y * ch;
    ctx.beginPath();
    if (cell.walls.n) { ctx.moveTo(x, y); ctx.lineTo(x + cw, y); }
    if (cell.walls.w) { ctx.moveTo(x, y); ctx.lineTo(x, y + ch); }
    ctx.stroke();
  }
  state.pearls.forEach((pearl, i) => {
    if (!state.explored.has(pearl.cell)) return;
    drawPearl(
      ctx, mapX + (pearl.cell.x + 0.5) * cw, mapY + (pearl.cell.y + 0.5) * ch,
      Math.min(cw, ch) * 0.42, time, pearl.taken,
    );
    void i;
  });
  if (state.explored.has(state.exit)) {
    ctx.fillStyle = '#a0f0dc';
    ctx.beginPath();
    ctx.arc(
      mapX + (state.exit.x + 0.5) * cw, mapY + (state.exit.y + 0.5) * ch,
      Math.min(cw, ch) * 0.5, 0, Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.fillStyle = CORAL;
  ctx.beginPath();
  ctx.arc(
    mapX + (state.player.cell.x + 0.5) * cw,
    mapY + (state.player.cell.y + 0.5) * ch,
    Math.max(3.4, Math.min(cw, ch) * 0.46), 0, Math.PI * 2,
  );
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  let y = mapY + mapH + 34;
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('TIDE PEARLS', PANEL.x + 22, y);
  state.pearls.forEach((pearl, i) => {
    drawPearl(ctx, PANEL.x + 196 + i * 42, y, 13, time, !pearl.taken);
  });
  y += 30;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(
    state.pearlsHeld >= state.pearls.length
      ? 'The moon gate stands open. Run!'
      : `${state.pearls.length - state.pearlsHeld} more and the gate opens.`,
    PANEL.x + 22, y,
  );

  y += 32;
  const rows = [
    ['Time', formatTime(state.elapsed)],
    ['Par', formatTime(state.par)],
    ['Steps', String(state.steps)],
    ['Stings', `${state.stings}  (+5s each)`],
    ['Hints', `${state.hintsUsed}  (+3s each)`],
    ['Best', state.best ? formatTime(state.best) : '—'],
  ];
  ctx.font = '600 15px system-ui, sans-serif';
  for (const [label, value] of rows) {
    ctx.fillStyle = DIM;
    ctx.textAlign = 'left';
    ctx.fillText(label, PANEL.x + 22, y);
    ctx.fillStyle = INK;
    ctx.textAlign = 'right';
    ctx.fillText(value, PANEL.x + PANEL.width - 22, y);
    y += 24;
  }
  ctx.textAlign = 'left';
  y += 8;
  ctx.fillStyle = GOLD;
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillText('HOW TO SWIM', PANEL.x + 22, y);
  y += 24;
  ctx.fillStyle = DIM;
  ctx.font = '600 13.5px system-ui, sans-serif';
  const help = [
    'WASD / arrows — scuttle',
    'Click a cell — chart a course',
    'H — hint trail (+3s)   P — pause',
    'R — restart reef   M — mute',
    'Jellies sting: +5s and a shove.',
  ];
  for (const line of help) {
    ctx.fillText(line, PANEL.x + 22, y);
    y += 19;
  }
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(4,22,30,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '800 64px Georgia, serif';
  ctx.fillText(title, VIEW.width / 2, 252);
  ctx.fillStyle = INK;
  ctx.font = '600 21px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 316 + i * 34));
  ctx.textAlign = 'left';
}

export function drawGame(ctx, state, time) {
  drawSea(ctx, time);
  drawHeader(ctx, state);
  const origin = boardOrigin(state.maze);
  // Board frame behind the reef.
  ctx.fillStyle = 'rgba(6,32,42,0.65)';
  roundRect(ctx, BOARD.x - 10, BOARD.y - 10, BOARD.width + 20, BOARD.height + 20, 18);
  ctx.fill();
  drawSand(ctx, state, origin);
  drawTrail(ctx, state, origin, time);
  for (const pearl of state.pearls) {
    if (pearl.taken) continue;
    const c = cellCentre(origin, pearl.cell);
    drawPearl(ctx, c.x, c.y, origin.size * 0.3, time, false);
  }
  drawCoralWalls(ctx, state, origin);
  drawMoonGate(ctx, state, origin, time);
  for (const jelly of state.jellies) {
    const x = origin.x + (jelly.px + 0.5) * origin.size;
    const y = origin.y + (jelly.py + 0.5) * origin.size;
    drawJelly(ctx, x, y, origin.size * 0.34, time, jelly.seed);
  }
  drawCrab(
    ctx,
    origin.x + (state.player.px + 0.5) * origin.size,
    origin.y + (state.player.py + 0.5) * origin.size,
    origin.size * 0.46,
    state.player.facing,
    time,
    time < state.invulnerableUntil,
  );
  if (state.flashUntil > time) {
    ctx.fillStyle = 'rgba(255,110,150,0.20)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  if (state.message && time < state.messageUntil) {
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(state.message).width + 44;
    ctx.fillStyle = 'rgba(6,32,42,0.88)';
    roundRect(ctx, VIEW.width / 2 - w / 2, 648, w, 46, 23);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.fillText(state.message, VIEW.width / 2, 672);
    ctx.textAlign = 'left';
  }
  drawPanel(ctx, state, time);

  if (state.phase === 'title') {
    overlay(ctx, 'PASANG', [
      'The tide has drowned the reef chart. You are the crab who redraws it.',
      'Gather 3 tide pearls, dodge the jelly sentries, reach the moon gate.',
      '',
      'Press Enter or click to begin the first reef.',
    ], GOLD);
  } else if (state.phase === 'paused') {
    overlay(ctx, 'Slack water', ['Paused. Press P or click to swim on.'], INK);
  } else if (state.phase === 'won') {
    const stars = '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars);
    overlay(ctx, 'The chart is whole', [
      `${state.levelName} charted in ${formatTime(state.elapsed)} against par ${formatTime(state.par)}.`,
      `${state.steps} steps · ${state.stings} stings · ${Math.round((state.explored.size / state.maze.cells.length) * 100)}% of the reef inked in.`,
      stars,
      state.levelIndex + 1 < state.levelCount
        ? 'Press Enter for the next reef.'
        : 'Every reef charted. Press Enter to sail the whole tide again.',
    ], GOLD);
  }
}
