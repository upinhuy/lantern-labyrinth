// Maze generation for Lantern Labyrinth.
// A perfect maze (one route between any two cells) grown by recursive
// backtracking, then dressed with an exit gate, locked doors and their
// keys, fireflies to collect and cracked trap floors.

import { mulberry32, shuffleInPlace, pickFrom } from './random.js';

export const DIRS = [
  { dx: 0, dy: -1, wall: 'n', opposite: 's' },
  { dx: 1, dy: 0, wall: 'e', opposite: 'w' },
  { dx: 0, dy: 1, wall: 's', opposite: 'n' },
  { dx: -1, dy: 0, wall: 'w', opposite: 'e' },
];

export function cellKey(x, y) {
  return `${x},${y}`;
}

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

export function isInside(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

export function hasWall(maze, x, y, dir) {
  if (!isInside(maze, x, y)) return true;
  return maze.cells[cellIndex(maze, x, y)].walls[dir.wall];
}

export function canStep(maze, x, y, dir) {
  if (hasWall(maze, x, y, dir)) return false;
  const nx = x + dir.dx;
  const ny = y + dir.dy;
  return isInside(maze, nx, ny);
}

// Breadth-first route between two cells, following open passages only.
// Returns the list of cells from start to goal, start included.
export function findPath(maze, sx, sy, gx, gy, blocked) {
  const start = cellKey(sx, sy);
  const goal = cellKey(gx, gy);
  const prev = new Map();
  const seen = new Set([start]);
  const queue = [{ x: sx, y: sy }];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cellKey(cur.x, cur.y) === goal) break;
    for (const dir of DIRS) {
      if (!canStep(maze, cur.x, cur.y, dir)) continue;
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      const key = cellKey(nx, ny);
      if (blocked && blocked.has(key)) continue;
      if (seen.has(key)) continue;
      seen.add(key);
      prev.set(key, cellKey(cur.x, cur.y));
      queue.push({ x: nx, y: ny });
    }
  }
  if (!seen.has(goal)) return null;
  const path = [];
  let at = goal;
  while (at !== start) {
    const [px, py] = at.split(',').map(Number);
    path.unshift({ x: px, y: py });
    at = prev.get(at);
  }
  path.unshift({ x: sx, y: sy });
  return path;
}

export function openNeighbourCount(maze, x, y) {
  let count = 0;
  for (const dir of DIRS) {
    if (canStep(maze, x, y, dir)) count++;
  }
  return count;
}

export function isDeadEnd(maze, x, y) {
  return openNeighbourCount(maze, x, y) === 1;
}

function carveMaze(cols, rows, rand) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ walls: { n: true, e: true, s: true, w: true }, visited: false });
    }
  }
  const at = (x, y) => cells[y * cols + x];
  const stack = [{ x: 0, y: 0 }];
  at(0, 0).visited = true;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (const dir of DIRS) {
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (!at(nx, ny).visited) options.push({ dir, nx, ny });
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const choice = pickFrom(options, rand);
    at(cur.x, cur.y).walls[choice.dir.wall] = false;
    at(choice.nx, choice.ny).walls[choice.dir.opposite] = false;
    at(choice.nx, choice.ny).visited = true;
    stack.push({ x: choice.nx, y: choice.ny });
  }
  return cells;
}

// A locked door sits on the solution path; its key hides in a dead end
// that can be reached without passing the door, so the level is always
// solvable. With no doors the key list stays empty.
function placeDoorsAndKeys(maze, rand) {
  const solution = findPath(maze, maze.start.x, maze.start.y, maze.exit.x, maze.exit.y, null);
  const doors = [];
  const keys = [];
  if (!solution || maze.doorCount === 0) return { doors, keys };
  const doorSpots = [];
  for (let i = 0; i < maze.doorCount; i++) {
    const at = Math.floor(solution.length * (0.55 + 0.18 * i));
    doorSpots.push(solution[Math.min(at, solution.length - 2)]);
  }
  const blocked = new Set(doorSpots.map((c) => cellKey(c.x, c.y)));
  for (const spot of doorSpots) {
    // Every dead end reachable from the start without crossing a door
    // is a fair hiding place for this door's key.
    const reachable = reachableCells(maze, maze.start.x, maze.start.y, blocked);
    const hiding = [];
    for (const key of reachable) {
      const [x, y] = key.split(',').map(Number);
      if (isDeadEnd(maze, x, y) && !(x === maze.start.x && y === maze.start.y)) hiding.push({ x, y });
    }
    const keyCell = hiding.length > 0 ? pickFrom(hiding, rand) : pickFrom([...reachable].map((k) => {
      const [x, y] = k.split(',').map(Number);
      return { x, y };
    }), rand);
    doors.push({ x: spot.x, y: spot.y, keyId: doors.length, open: false });
    keys.push({ x: keyCell.x, y: keyCell.y, keyId: doors.length - 1, taken: false });
  }
  return { doors, keys };
}

function reachableCells(maze, sx, sy, blocked) {
  const seen = new Set([cellKey(sx, sy)]);
  const queue = [{ x: sx, y: sy }];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const dir of DIRS) {
      if (!canStep(maze, cur.x, cur.y, dir)) continue;
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      const key = cellKey(nx, ny);
      if (blocked && blocked.has(key)) continue;
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ x: nx, y: ny });
    }
  }
  return seen;
}

function scatter(maze, rand, count, avoid) {
  const placed = [];
  const avoidKeys = new Set(avoid.map((c) => cellKey(c.x, c.y)));
  let guard = 0;
  while (placed.length < count && guard < 4000) {
    guard++;
    const x = Math.floor(rand() * maze.cols);
    const y = Math.floor(rand() * maze.rows);
    const key = cellKey(x, y);
    if (avoidKeys.has(key)) continue;
    if (placed.some((c) => c.x === x && c.y === y)) continue;
    placed.push({ x, y });
    avoidKeys.add(key);
  }
  return placed;
}

export function generateMaze(config, seed) {
  const rand = mulberry32(seed);
  const cells = carveMaze(config.cols, config.rows, rand);
  const maze = {
    cols: config.cols,
    rows: config.rows,
    cells,
    start: { x: 0, y: 0 },
    exit: { x: config.cols - 1, y: config.rows - 1 },
    doorCount: config.doors,
    doors: [],
    keys: [],
    fireflies: [],
    traps: [],
    solution: [],
  };
  maze.solution = findPath(maze, 0, 0, config.cols - 1, config.rows - 1, null) || [];
  const placed = placeDoorsAndKeys(maze, rand);
  maze.doors = placed.doors;
  maze.keys = placed.keys;
  const avoid = [
    maze.start,
    maze.exit,
    ...maze.doors,
    ...maze.keys,
  ];
  maze.fireflies = scatter(maze, rand, config.fireflies, avoid).map((c) => ({ ...c, taken: false }));
  maze.traps = scatter(maze, rand, config.traps, [...avoid, ...maze.fireflies]);
  return maze;
}

export function doorAt(maze, x, y) {
  return maze.doors.find((d) => d.x === x && d.y === y) || null;
}

export function keyAt(maze, x, y) {
  return maze.keys.find((k) => k.x === x && k.y === y && !k.taken) || null;
}

export function fireflyAt(maze, x, y) {
  return maze.fireflies.find((f) => f.x === x && f.y === y && !f.taken) || null;
}

export function trapAt(maze, x, y) {
  return maze.traps.find((t) => t.x === x && t.y === y) || null;
}
