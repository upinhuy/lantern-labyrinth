// Keyboard and mouse input for Lantern Labyrinth.
// Arrow keys and WASD step one cell at a time; a mouse click on a lit
// tile walks the shortest open route there. Enter starts, R restarts,
// M mutes.

import { DIRS, canStep, findPath } from './maze.js';
import { MAZE_X, MAZE_Y, MAZE_SIZE } from './config.js';

const KEY_DIRS = {
  ArrowUp: DIRS[0],
  w: DIRS[0],
  W: DIRS[0],
  ArrowRight: DIRS[1],
  d: DIRS[1],
  D: DIRS[1],
  ArrowDown: DIRS[2],
  s: DIRS[2],
  S: DIRS[2],
  ArrowLeft: DIRS[3],
  a: DIRS[3],
  A: DIRS[3],
};

export function createInput() {
  return {
    // The direction key held down most recently, or null.
    heldDir: null,
    // A one-shot action the game loop should run once: 'start' | 'restart' | 'mute' | null.
    action: null,
    // The maze cell the player clicked, or null.
    clickedCell: null,
  };
}

export function attachInput(input, canvas, game) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (KEY_DIRS[event.key]) event.preventDefault();
      return;
    }
    const dir = KEY_DIRS[event.key];
    if (dir) {
      event.preventDefault();
      input.heldDir = dir;
      game.onStepKey(dir);
      return;
    }
    if (event.key === 'Enter') {
      input.action = 'start';
    } else if (event.key === 'r' || event.key === 'R') {
      input.action = 'restart';
    } else if (event.key === 'm' || event.key === 'M') {
      input.action = 'mute';
    }
  });
  window.addEventListener('keyup', (event) => {
    const dir = KEY_DIRS[event.key];
    if (dir && input.heldDir === dir) input.heldDir = null;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (event.clientX - rect.left) * scaleX;
    const py = (event.clientY - rect.top) * scaleY;
    input.clickedCell = { px, py };
    game.onCanvasClick(px, py);
  });
}

// Turn a canvas pixel into the maze cell under it, or null.
export function pixelToCell(maze, px, py) {
  const cell = MAZE_SIZE / maze.cols;
  const gx = Math.floor((px - MAZE_X) / cell);
  const gy = Math.floor((py - MAZE_Y) / cell);
  if (gx < 0 || gy < 0 || gx >= maze.cols || gy >= maze.rows) return null;
  return { x: gx, y: gy };
}

// The shortest open route from the player to a clicked cell, or null
// when the click is unreachable. A route that avoids locked doors is
// tried first; a route through locked doors is allowed when the player
// holds a key for each door on the way (the walk unlocks them as it goes).
export function routeToCell(maze, player, target) {
  if (target.x === player.x && target.y === player.y) return null;
  const lockedDoors = new Set();
  for (const door of maze.doors) {
    if (!door.open) lockedDoors.add(`${door.x},${door.y}`);
  }
  const clearRoute = findPath(maze, player.x, player.y, target.x, target.y, lockedDoors);
  if (clearRoute && clearRoute.length >= 2) return clearRoute;
  const route = findPath(maze, player.x, player.y, target.x, target.y, null);
  if (!route || route.length < 2) return null;
  const doorsOnRoute = route.filter((c) => lockedDoors.has(`${c.x},${c.y}`)).length;
  if (doorsOnRoute <= player.keysHeld) return route;
  return null;
}

export { canStep };
