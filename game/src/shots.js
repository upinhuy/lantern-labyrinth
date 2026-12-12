// Deterministic screenshot states for Lantern Labyrinth.
// ?shot=start  — level 1, fresh at the entrance, timer 00:00.
// ?shot=play   — level 1, walked partway along the solution, minimap
//                partly filled, a few fireflies gathered, timer 01:23.
// ?shot=exit   — level 1, two cells from the glowing gate, timer 02:41.
// ?shot=win    — the win screen after all three levels, fixed stats.
// Shot mode freezes the lantern flicker and the timer, so the same URL
// always renders the same pixels.

import { findPath } from './maze.js';
import { revealAround } from './lantern.js';
import { formatTime } from './hud.js';

export const SHOT_SEED = 7;

export function readShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number.parseInt(params.get('seed') || '', 10);
  return {
    shot: shot === 'start' || shot === 'play' || shot === 'exit' || shot === 'win' ? shot : null,
    seed: Number.isFinite(seed) ? seed : SHOT_SEED,
  };
}

// Walk the player along the solution path for `steps` cells, collecting
// whatever lies on the way, exactly as a real walk would.
function walkSolution(game, steps) {
  const route = game.maze.solution;
  const upto = Math.min(steps, route.length - 1);
  for (let i = 1; i <= upto; i++) {
    const cell = route[i];
    game.player.x = cell.x;
    game.player.y = cell.y;
    game.player.px = cell.x;
    game.player.py = cell.y;
    game.player.steps += 1;
    game.totalSteps += 1;
    game.onArrive(cell.x, cell.y, { silent: true });
    revealAround(game.lantern, game.maze, cell.x, cell.y);
  }
}

export function applyShot(game, shot) {
  game.shotMode = true;
  game.state = 'playing';
  if (shot === 'start') {
    game.runSeconds = 0;
    game.levelSeconds = 0;
    game.message = 'Find the glowing gate. Fireflies feed your lantern.';
    revealAround(game.lantern, game.maze, game.player.x, game.player.y);
    return;
  }
  if (shot === 'play') {
    const route = game.maze.solution;
    walkSolution(game, Math.floor(route.length * 0.45));
    game.runSeconds = 83;
    game.levelSeconds = 83;
    game.message = 'Dead end! The lantern burns oil for every wrong turn.';
    return;
  }
  if (shot === 'exit') {
    const route = game.maze.solution;
    walkSolution(game, route.length - 3);
    game.runSeconds = 161;
    game.levelSeconds = 161;
    game.message = 'The gate is near — follow the green glow.';
    return;
  }
  if (shot === 'win') {
    game.state = 'won';
    game.runSeconds = 487;
    game.levelSeconds = 142;
    game.totalSteps = 412;
    game.totalFireflies = 19;
    game.totalFirefliesMax = 23;
    game.totalExplored = 612;
    game.totalCells = 707;
    game.score = 2840;
    game.message = 'All three mazes lit.';
    return;
  }
}

export function shotLabel(shot) {
  return shot === 'win' ? 'win' : shot === 'exit' ? 'exit' : shot === 'play' ? 'play' : 'start';
}

export { formatTime };
