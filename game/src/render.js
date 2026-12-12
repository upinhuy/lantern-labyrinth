// Rendering for Lantern Labyrinth: the maze, the lantern light, the
// exit gate, the things to find, and the screens between runs. The
// lantern's glow is the whole look: lit cells are warm and readable,
// explored cells are dim, unseen cells are dark.

import { PALETTE, MAZE_X, MAZE_Y, MAZE_SIZE } from './config.js';
import { isExplored, lightRadius } from './lantern.js';
import { hasWall } from './maze.js';
import { formatTime, drawCenterCard } from './hud.js';

export function cellSize(maze) {
  return MAZE_SIZE / maze.cols;
}

function cellCenter(maze, x, y) {
  const s = cellSize(maze);
  return { cx: MAZE_X + (x + 0.5) * s, cy: MAZE_Y + (y + 0.5) * s };
}

// How bright a cell is: 1 inside the lantern's light, 0.7 just outside
// it, 0.45 once seen, and 0.22 never seen — the labyrinth is always
// faintly readable, so a dead end can be felt coming, while the lit
// cells are where the player actually is. In shot mode the flicker is
// frozen so renders repeat.
function cellBrightness(lantern, maze, x, y, px, py, flicker) {
  const dist = Math.hypot(x + 0.5 - (px + 0.5), y + 0.5 - (py + 0.5));
  const radius = lightRadius(lantern) * (1 + flicker * 0.05);
  if (dist <= radius) return 1;
  if (dist <= radius + 1.2) return 0.7;
  if (isExplored(lantern, x, y)) return 0.45;
  return 0.22;
}

function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * factor);
  const g = Math.round(((n >> 8) & 255) * factor);
  const b = Math.round((n & 255) * factor);
  return `rgb(${r},${g},${b})`;
}

export function drawMaze(ctx, game) {
  const { maze, lantern, player } = game;
  const s = cellSize(maze);
  const flicker = game.shotMode ? 0 : Math.sin(game.elapsed * 7) * 0.5 + Math.sin(game.elapsed * 13.7) * 0.5;

  ctx.save();
  ctx.fillStyle = PALETTE.page;
  ctx.fillRect(MAZE_X - 4, MAZE_Y - 4, MAZE_SIZE + 8, MAZE_SIZE + 8);

  // Floors.
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const b = cellBrightness(lantern, maze, x, y, player.px, player.py, flicker);
      const colour = b >= 1 ? PALETTE.floorLit : b >= 0.7 ? shade(PALETTE.floorLit, 0.85) : b >= 0.45 ? shade(PALETTE.floorSeen, 0.8) : shade(PALETTE.floorSeen, 0.35);
      ctx.fillStyle = colour;
      ctx.fillRect(MAZE_X + x * s + 1, MAZE_Y + y * s + 1, s - 2, s - 2);
    }
  }

  // Cracked trap floors, only where the lantern has been.
  for (const trap of maze.traps) {
    if (!isExplored(lantern, trap.x, trap.y)) continue;
    const { cx, cy } = cellCenter(maze, trap.x, trap.y);
    ctx.strokeStyle = PALETTE.trap;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.28, cy - s * 0.2);
    ctx.lineTo(cx - s * 0.05, cy + s * 0.05);
    ctx.lineTo(cx + s * 0.22, cy - s * 0.12);
    ctx.moveTo(cx + s * 0.1, cy + s * 0.25);
    ctx.lineTo(cx - s * 0.18, cy + s * 0.05);
    ctx.stroke();
  }

  // Walls: thick, warm stone, brighter where lit, faint where unseen.
  ctx.lineCap = 'square';
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const b = cellBrightness(lantern, maze, x, y, player.px, player.py, flicker);
      const px = MAZE_X + x * s;
      const py = MAZE_Y + y * s;
      ctx.strokeStyle = b >= 1 ? PALETTE.wallTop : b >= 0.45 ? PALETTE.wall : shade(PALETTE.wall, 0.45);
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (hasWall(maze, x, y, { wall: 'n' })) { ctx.moveTo(px, py); ctx.lineTo(px + s, py); }
      if (hasWall(maze, x, y, { wall: 's' })) { ctx.moveTo(px, py + s); ctx.lineTo(px + s, py + s); }
      if (hasWall(maze, x, y, { wall: 'w' })) { ctx.moveTo(px, py); ctx.lineTo(px, py + s); }
      if (hasWall(maze, x, y, { wall: 'e' })) { ctx.moveTo(px + s, py); ctx.lineTo(px + s, py + s); }
      ctx.stroke();
    }
  }

  // The exit gate: a glowing green arch, always visible once seen.
  drawExitGate(ctx, game);

  // Fireflies: small amber glows that pulse.
  for (const fly of maze.fireflies) {
    if (fly.taken) continue;
    if (!isExplored(lantern, fly.x, fly.y)) continue;
    const { cx, cy } = cellCenter(maze, fly.x, fly.y);
    const pulse = game.shotMode ? 0.8 : 0.6 + 0.4 * Math.sin(game.elapsed * 4 + fly.x * 1.3 + fly.y * 2.1);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.firefly;
    ctx.shadowColor = PALETTE.firefly;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(s * 0.14, 4), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Keys: gold, with a ring, where the lantern has been.
  for (const key of maze.keys) {
    if (key.taken) continue;
    if (!isExplored(lantern, key.x, key.y)) continue;
    const { cx, cy } = cellCenter(maze, key.x, key.y);
    ctx.save();
    ctx.fillStyle = PALETTE.key;
    ctx.shadowColor = PALETTE.key;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(cx - s * 0.08, cy, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx + s * 0.02, cy - s * 0.04, s * 0.22, s * 0.08);
    ctx.restore();
  }

  // Locked doors: barred gates over their cell.
  for (const door of maze.doors) {
    if (door.open) continue;
    const { cx, cy } = cellCenter(maze, door.x, door.y);
    ctx.save();
    ctx.fillStyle = 'rgba(92, 69, 32, 0.92)';
    ctx.fillRect(cx - s * 0.42, cy - s * 0.42, s * 0.84, s * 0.84);
    ctx.strokeStyle = PALETTE.door;
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * s * 0.26, cy - s * 0.42);
      ctx.lineTo(cx + i * s * 0.26, cy + s * 0.42);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.key;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPlayer(ctx, game);
  drawDarkness(ctx, game);
  ctx.restore();
}

function drawExitGate(ctx, game) {
  const { maze, lantern } = game;
  const s = cellSize(maze);
  const { cx, cy } = cellCenter(maze, maze.exit.x, maze.exit.y);
  const seen = isExplored(lantern, maze.exit.x, maze.exit.y);
  const pulse = game.shotMode ? 1 : 0.75 + 0.25 * Math.sin(game.elapsed * 3);
  ctx.save();
  // A beacon the player can spot across the dark, even before exploring.
  ctx.globalAlpha = seen ? 0.9 : 0.35;
  ctx.fillStyle = PALETTE.exitGlow;
  ctx.shadowColor = PALETTE.exitGlow;
  ctx.shadowBlur = 22 * pulse;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0d2818';
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.exitGate;
  ctx.font = `700 ${Math.max(Math.round(s * 0.42), 12)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦', cx, cy + 1);
  ctx.restore();
}

function drawPlayer(ctx, game) {
  const { maze, player, lantern } = game;
  const s = cellSize(maze);
  const cx = MAZE_X + (player.px + 0.5) * s;
  const cy = MAZE_Y + (player.py + 0.5) * s;
  const r = s * 0.3;
  ctx.save();
  // Lantern halo.
  const halo = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 3.2);
  const glow = Math.max(0.25, lantern.oil / lantern.maxOil);
  halo.addColorStop(0, `rgba(255, 207, 94, ${0.5 * glow})`);
  halo.addColorStop(1, 'rgba(255, 207, 94, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  // Cloak.
  ctx.fillStyle = PALETTE.playerCloak;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.85, cy + r * 0.7);
  ctx.lineTo(cx - r * 0.85, cy + r * 0.7);
  ctx.closePath();
  ctx.fill();
  // Hooded head.
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.15, r * 0.52, 0, Math.PI * 2);
  ctx.fill();
  // The lantern itself, held out in front.
  const lx = cx + player.facing.dx * r * 1.15;
  const ly = cy + player.facing.dy * r * 1.15;
  ctx.fillStyle = PALETTE.lanternGlow;
  ctx.shadowColor = PALETTE.lanternGlow;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(lx, ly, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Darkness beyond the light: a soft radial mask centred on the player.
function drawDarkness(ctx, game) {
  const { maze, player, lantern } = game;
  const s = cellSize(maze);
  const cx = MAZE_X + (player.px + 0.5) * s;
  const cy = MAZE_Y + (player.py + 0.5) * s;
  const radius = lightRadius(lantern) * s * 1.15;
  const g = ctx.createRadialGradient(cx, cy, radius * 0.55, cx, cy, radius);
  g.addColorStop(0, 'rgba(10, 7, 20, 0)');
  g.addColorStop(1, 'rgba(10, 7, 20, 0.55)');
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(MAZE_X, MAZE_Y, MAZE_SIZE, MAZE_SIZE);
  ctx.restore();
}

export function drawTitleScreen(ctx, game) {
  drawMaze(ctx, game);
  ctx.save();
  ctx.fillStyle = 'rgba(10, 7, 20, 0.78)';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 64px Georgia, serif';
  ctx.fillText('🏮 LANTERN LABYRINTH', ctx.canvas.width / 2, 210);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '500 22px system-ui, sans-serif';
  ctx.fillText('Three dark mazes. One lantern. Find the glowing gate.', ctx.canvas.width / 2, 268);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '500 18px system-ui, sans-serif';
  const lines = [
    'Move with arrow keys or WASD — or click a lit tile to walk there.',
    'Collect fireflies to feed your lantern. Keys open locked doors.',
    'Dead ends and cracked floors burn oil. When the oil runs out, the dark wins.',
    '',
    'Press ENTER or click to begin',
  ];
  lines.forEach((line, i) => ctx.fillText(line, ctx.canvas.width / 2, 330 + i * 32));
  ctx.restore();
}

export function drawLevelClear(ctx, game) {
  drawMaze(ctx, game);
  drawCenterCard(
    ctx,
    'LEVEL CLEAR',
    [
      `You found the gate in ${formatTime(game.levelSeconds)} with ${game.player.steps} steps.`,
      `Fireflies this level: ${game.levelFireflies}  ·  Oil left: ${Math.ceil(game.lantern.oil)}%`,
      'Press ENTER for the next maze — it is bigger, and darker.',
    ],
    PALETTE.ok,
  );
}

export function drawWinScreen(ctx, game) {
  ctx.save();
  ctx.fillStyle = PALETTE.page;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.exitGate;
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText('✦ THE LABYRINTH IS LIT ✦', ctx.canvas.width / 2, 180);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '500 22px system-ui, sans-serif';
  ctx.fillText('You carried the light through all three mazes.', ctx.canvas.width / 2, 232);
  const rows = [
    `Total time   ${formatTime(game.runSeconds)}`,
    `Total steps   ${game.totalSteps}`,
    `Fireflies   ${game.totalFireflies} / ${game.totalFirefliesMax}`,
    `Map explored   ${Math.round((game.totalExplored / game.totalCells) * 100)}%`,
    `Score   ${game.score}`,
  ];
  ctx.font = '600 24px system-ui, sans-serif';
  rows.forEach((row, i) => ctx.fillText(row, ctx.canvas.width / 2, 300 + i * 44));
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '500 18px system-ui, sans-serif';
  ctx.fillText('Press R to light the lantern again.', ctx.canvas.width / 2, 560);
  ctx.restore();
}

export function drawGameOver(ctx, game) {
  drawMaze(ctx, game);
  drawCenterCard(
    ctx,
    'THE LANTERN WENT OUT',
    [
      `The dark took the maze on level ${game.levelIndex + 1} after ${formatTime(game.runSeconds)}.`,
      `Fireflies gathered: ${game.totalFireflies}  ·  Steps: ${game.totalSteps}`,
      'Press R to try again — the maze will be a new one.',
    ],
    PALETTE.danger,
  );
}

