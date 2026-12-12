// The minimap: a small map of the labyrinth that fills in as the player
// explores. Unvisited cells stay dark; explored corridors glow softly;
// the player is a gold dot and the exit gate a green one.

import { PALETTE, PANEL_X } from './config.js';
import { isExplored } from './lantern.js';
import { hasWall } from './maze.js';

export const MINIMAP_X = PANEL_X + 24;
export const MINIMAP_Y = 128;
export const MINIMAP_SIZE = 252;

export function drawMinimap(ctx, maze, lantern, player) {
  const x0 = MINIMAP_X;
  const y0 = MINIMAP_Y;
  const size = MINIMAP_SIZE;
  const cell = size / maze.cols;

  ctx.save();
  ctx.fillStyle = '#0d0a18';
  ctx.fillRect(x0 - 6, y0 - 6, size + 12, size + 12);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x0 - 6, y0 - 6, size + 12, size + 12);

  // Explored corridors, dim where the lantern has been, bright near it.
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!isExplored(lantern, x, y)) continue;
      const near = Math.hypot(x - player.px, y - player.py) <= lantern.litRadius;
      ctx.fillStyle = near ? '#6b5296' : '#3a2f5e';
      ctx.fillRect(x0 + x * cell + 0.5, y0 + y * cell + 0.5, cell - 1, cell - 1);
    }
  }

  // Walls of explored cells, so the map reads as a maze, not a blob.
  ctx.strokeStyle = 'rgba(20, 14, 36, 0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!isExplored(lantern, x, y)) continue;
      const px = x0 + x * cell;
      const py = y0 + y * cell;
      if (hasWall(maze, x, y, { wall: 'n' })) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (hasWall(maze, x, y, { wall: 's' })) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (hasWall(maze, x, y, { wall: 'w' })) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      if (hasWall(maze, x, y, { wall: 'e' })) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
    }
  }
  ctx.stroke();

  // The exit gate, always marked once the player has seen its cell.
  if (isExplored(lantern, maze.exit.x, maze.exit.y)) {
    ctx.fillStyle = PALETTE.exitGate;
    ctx.beginPath();
    ctx.arc(x0 + (maze.exit.x + 0.5) * cell, y0 + (maze.exit.y + 0.5) * cell, Math.max(cell * 0.42, 3), 0, Math.PI * 2);
    ctx.fill();
  }

  // The player, a gold dot with a soft ring.
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x0 + (player.px + 0.5) * cell, y0 + (player.py + 0.5) * cell, Math.max(cell * 0.4, 3), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 210, 74, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x0 + (player.px + 0.5) * cell, y0 + (player.py + 0.5) * cell, Math.max(cell * 0.4, 3) + 3, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export function exploredShare(lantern, maze) {
  return lantern.explored.size / (maze.cols * maze.rows);
}
