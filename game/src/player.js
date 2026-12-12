// The lantern-bearer: where they stand, how they glide between cells,
// and what the run has cost them so far.

import { MOVE_SECONDS_PER_CELL } from './config.js';
import { DIRS, canStep, cellKey, doorAt } from './maze.js';

export function createPlayer(maze) {
  return {
    // Grid cell the player stands on.
    x: maze.start.x,
    y: maze.start.y,
    // Smooth pixel position, in cell units, gliding toward the target.
    px: maze.start.x,
    py: maze.start.y,
    // Queued waypoints for click-to-move, each {x, y}.
    path: [],
    // The cell the player is gliding toward, or null when still.
    movingTo: null,
    moveProgress: 0,
    steps: 0,
    keysHeld: 0,
    fireflies: 0,
    facing: { dx: 1, dy: 0 },
  };
}

export function playerIsMoving(player) {
  return player.movingTo !== null || player.path.length > 0;
}

// The next cell in the queued route, or null when the player is still.
function nextWaypoint(player) {
  if (player.path.length === 0) return null;
  return player.path[0];
}

export function tryStep(player, maze, dir) {
  if (player.movingTo !== null) return false;
  if (!canStep(maze, player.x, player.y, dir)) return { blocked: true };
  const nx = player.x + dir.dx;
  const ny = player.y + dir.dy;
  const door = doorAt(maze, nx, ny);
  if (door && !door.open) {
    if (player.keysHeld > 0) {
      door.open = true;
      player.keysHeld -= 1;
      return { unlocked: true, door };
    }
    return { locked: true, door };
  }
  player.movingTo = { x: nx, y: ny };
  player.moveProgress = 0;
  player.facing = { dx: dir.dx, dy: dir.dy };
  return { started: true };
}

export function queueRoute(player, route) {
  // Drop the first cell: it is where the player already stands.
  player.path = route.slice(1).map((c) => ({ x: c.x, y: c.y }));
}

// Advance the glide by dt seconds. Returns the cell the player arrived
// on this tick, or null.
export function updatePlayer(player, maze, dt) {
  if (player.movingTo === null) {
    const next = nextWaypoint(player);
    if (next) {
      const dx = next.x - player.x;
      const dy = next.y - player.y;
      const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
      if (dir) {
        const res = tryStep(player, maze, dir);
        if (res && res.blocked) player.path = [];
        if (res && res.locked) player.path = [];
      } else {
        player.path = [];
      }
    }
    return null;
  }
  player.moveProgress += dt / MOVE_SECONDS_PER_CELL;
  const t = Math.min(player.moveProgress, 1);
  player.px = player.x + (player.movingTo.x - player.x) * t;
  player.py = player.y + (player.movingTo.y - player.y) * t;
  if (player.moveProgress >= 1) {
    player.x = player.movingTo.x;
    player.y = player.movingTo.y;
    player.px = player.x;
    player.py = player.y;
    player.movingTo = null;
    player.moveProgress = 0;
    player.steps += 1;
    if (player.path.length > 0) player.path.shift();
    return { x: player.x, y: player.y };
  }
  return null;
}

export function playerCellKey(player) {
  return cellKey(player.x, player.y);
}
