// The lantern: its oil, its light, and what the player has seen.
// Oil burns as time passes and as the player walks; a wrong turn into a
// dead end and a cracked trap floor burn extra. When the oil runs out the
// light dies and the run ends. Explored cells stay on the minimap.

import {
  LIGHT_MAX_CELLS,
  LIGHT_MIN_CELLS,
  OIL_DEAD_END_COST,
  OIL_DRAIN_PER_SECOND,
  OIL_FIREFLY_GAIN,
  OIL_PER_STEP,
  OIL_TRAP_COST,
} from './config.js';
import { cellKey, isDeadEnd, trapAt } from './maze.js';

export function createLantern(oilStart) {
  return {
    oil: oilStart,
    maxOil: 100,
    litRadius: LIGHT_MAX_CELLS,
    // Cells the player has ever stood near, by "x,y" key.
    explored: new Set(),
    deadEndsPaid: new Set(),
    trapsSprung: new Set(),
  };
}

export function lightRadius(lantern) {
  const share = Math.max(lantern.oil, 0) / lantern.maxOil;
  return LIGHT_MIN_CELLS + (LIGHT_MAX_CELLS - LIGHT_MIN_CELLS) * share;
}

export function drainOil(lantern, dt) {
  lantern.oil = Math.max(0, lantern.oil - OIL_DRAIN_PER_SECOND * dt);
  lantern.litRadius = lightRadius(lantern);
}

export function oilForStep(lantern) {
  lantern.oil = Math.max(0, lantern.oil - OIL_PER_STEP);
  lantern.litRadius = lightRadius(lantern);
}

export function gainFireflyOil(lantern) {
  lantern.oil = Math.min(lantern.maxOil, lantern.oil + OIL_FIREFLY_GAIN);
  lantern.litRadius = lightRadius(lantern);
}

// Mark every cell inside the light as explored, so the minimap fills
// as the player walks. Returns the count of newly explored cells.
export function revealAround(lantern, maze, px, py) {
  const radius = lightRadius(lantern);
  let fresh = 0;
  const r = Math.ceil(radius);
  for (let y = Math.floor(py) - r; y <= Math.floor(py) + r; y++) {
    for (let x = Math.floor(px) - r; x <= Math.floor(px) + r; x++) {
      if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) continue;
      const dist = Math.hypot(x - px, y - py);
      if (dist > radius + 0.5) continue;
      const key = cellKey(x, y);
      if (!lantern.explored.has(key)) {
        lantern.explored.add(key);
        fresh++;
      }
    }
  }
  return fresh;
}

export function isExplored(lantern, x, y) {
  return lantern.explored.has(cellKey(x, y));
}

// A wrong turn costs oil the first time the player walks into a dead end.
export function deadEndPenalty(lantern, maze, x, y) {
  const key = cellKey(x, y);
  if (!isDeadEnd(maze, x, y)) return 0;
  if (x === maze.start.x && y === maze.start.y) return 0;
  if (x === maze.exit.x && y === maze.exit.y) return 0;
  if (lantern.deadEndsPaid.has(key)) return 0;
  lantern.deadEndsPaid.add(key);
  lantern.oil = Math.max(0, lantern.oil - OIL_DEAD_END_COST);
  lantern.litRadius = lightRadius(lantern);
  return OIL_DEAD_END_COST;
}

// A cracked floor costs oil the first time the player steps on it.
export function trapPenalty(lantern, maze, x, y) {
  const trap = trapAt(maze, x, y);
  if (!trap) return 0;
  const key = cellKey(x, y);
  if (lantern.trapsSprung.has(key)) return 0;
  lantern.trapsSprung.add(key);
  lantern.oil = Math.max(0, lantern.oil - OIL_TRAP_COST);
  lantern.litRadius = lightRadius(lantern);
  return OIL_TRAP_COST;
}

export function lanternIsOut(lantern) {
  return lantern.oil <= 0;
}
