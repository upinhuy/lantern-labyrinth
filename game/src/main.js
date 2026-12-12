// Lantern Labyrinth: the game loop, the run's state machine and the
// wiring between input, maze, lantern, sound and rendering.

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  levelConfig,
  levelSeed,
  OIL_FIREFLY_GAIN,
} from './config.js';
import { generateMaze, fireflyAt, keyAt, doorAt, cellKey } from './maze.js';
import { createPlayer, tryStep, queueRoute, updatePlayer } from './player.js';
import {
  createLantern,
  drainOil,
  oilForStep,
  gainFireflyOil,
  revealAround,
  deadEndPenalty,
  trapPenalty,
  lanternIsOut,
} from './lantern.js';
import { drawMinimap } from './minimap.js';
import { drawTopBar, drawSidePanel } from './hud.js';
import {
  drawMaze,
  drawTitleScreen,
  drawLevelClear,
  drawWinScreen,
  drawGameOver,
} from './render.js';
import {
  createAudio,
  playStep,
  playBump,
  playFirefly,
  playKey,
  playDoor,
  playTrap,
  playDeadEnd,
  playLevelClear,
  playWin,
  playGameOver,
  toggleMute,
} from './audio.js';
import { createInput, attachInput, pixelToCell, routeToCell } from './input.js';
import { readShotParams, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const game = {
  state: 'title', // title | playing | levelClear | won | gameover
  levelIndex: 0,
  levelName: levelConfig(0).name,
  levelPar: levelConfig(0).parSeconds,
  maze: null,
  player: null,
  lantern: null,
  audio: createAudio(),
  input: createInput(),
  runSeconds: 0,
  levelSeconds: 0,
  elapsed: 0,
  totalSteps: 0,
  totalFireflies: 0,
  totalFirefliesMax: 0,
  levelFireflies: 0,
  totalExplored: 0,
  totalCells: 0,
  score: 0,
  message: 'Find the glowing gate. Fireflies feed your lantern.',
  shotMode: false,
  baseSeed: 7,
};

export function startLevel(levelIndex) {
  const config = levelConfig(levelIndex);
  const seed = levelSeed(game.baseSeed, levelIndex);
  game.levelIndex = levelIndex;
  game.levelName = config.name;
  game.levelPar = config.parSeconds;
  game.maze = generateMaze(config, seed);
  game.player = createPlayer(game.maze);
  game.lantern = createLantern(config.oilStart);
  game.levelSeconds = 0;
  game.levelFireflies = 0;
  game.totalFirefliesMax += config.fireflies;
  game.totalCells += config.cols * config.rows;
  revealAround(game.lantern, game.maze, game.player.x, game.player.y);
  game.message = `Level ${levelIndex + 1}: ${config.name} — find the glowing gate.`;
}

export function startRun(seed) {
  game.baseSeed = seed;
  game.runSeconds = 0;
  game.totalSteps = 0;
  game.totalFireflies = 0;
  game.totalFirefliesMax = 0;
  game.totalExplored = 0;
  game.totalCells = 0;
  game.score = 0;
  game.state = 'playing';
  startLevel(0);
}

function levelClear() {
  const timeBonus = Math.max(0, Math.round((game.levelPar - game.levelSeconds) * 2));
  const oilBonus = Math.round(game.lantern.oil * 5);
  game.score += 500 + timeBonus + oilBonus;
  game.totalExplored += game.lantern.explored.size;
  game.state = 'levelClear';
  playLevelClear(game.audio);
  game.message = `Gate found in ${Math.floor(game.levelSeconds)}s — the next maze is bigger.`;
}

function winRun() {
  game.totalExplored += game.lantern.explored.size;
  game.state = 'won';
  playWin(game.audio);
  game.message = 'All three mazes lit.';
}

// What happens when the player arrives on a cell: pickups, penalties,
// the locked door's key, and the exit gate.
export function onArrive(x, y, opts = {}) {
  const silent = opts.silent === true;
  const fly = fireflyAt(game.maze, x, y);
  if (fly) {
    fly.taken = true;
    game.totalFireflies += 1;
    game.levelFireflies += 1;
    gainFireflyOil(game.lantern);
    if (!silent) {
      playFirefly(game.audio);
      game.message = `Firefly caught! +${OIL_FIREFLY_GAIN} oil.`;
    }
  }
  const key = keyAt(game.maze, x, y);
  if (key) {
    key.taken = true;
    game.player.keysHeld += 1;
    if (!silent) {
      playKey(game.audio);
      game.message = 'A brass key! It opens one locked door.';
    }
  }
  const deadCost = deadEndPenalty(game.lantern, game.maze, x, y);
  if (deadCost > 0 && !silent) {
    playDeadEnd(game.audio);
    game.message = `Dead end! The lantern burns ${deadCost} oil for the wrong turn.`;
  }
  const trapCost = trapPenalty(game.lantern, game.maze, x, y);
  if (trapCost > 0 && !silent) {
    playTrap(game.audio);
    game.message = `Cracked floor! The lantern loses ${trapCost} oil.`;
  }
  if (x === game.maze.exit.x && y === game.maze.exit.y) {
    if (game.levelIndex + 1 >= 3) winRun();
    else levelClear();
  }
}

game.onArrive = onArrive;

game.onStepKey = function onStepKey(dir) {
  if (game.state === 'title' || game.state === 'levelClear') {
    if (game.state === 'levelClear') {
      game.state = 'playing';
      startLevel(game.levelIndex + 1);
    }
    return;
  }
  if (game.state !== 'playing') return;
  game.player.path = [];
  const res = tryStep(game.player, game.maze, dir);
  if (!res) return;
  if (res.blocked) {
    playBump(game.audio);
    return;
  }
  if (res.locked) {
    playBump(game.audio);
    game.message = 'Locked! Find the brass key first.';
    return;
  }
  if (res.unlocked) {
    playDoor(game.audio);
    game.message = 'The key turns. The barred door swings open.';
  }
  if (res.started) playStep(game.audio);
};

game.onCanvasClick = function onCanvasClick(px, py) {
  if (game.state === 'title') {
    startRun(game.baseSeed);
    return;
  }
  if (game.state === 'levelClear') {
    game.state = 'playing';
    startLevel(game.levelIndex + 1);
    return;
  }
  if (game.state !== 'playing') return;
  const cell = pixelToCell(game.maze, px, py);
  if (!cell) return;
  const route = routeToCell(game.maze, game.player, cell);
  if (route) queueRoute(game.player, route);
};

function handleAction() {
  const action = game.input.action;
  game.input.action = null;
  if (action === 'start') {
    if (game.state === 'title') startRun(game.baseSeed);
    else if (game.state === 'levelClear') {
      game.state = 'playing';
      startLevel(game.levelIndex + 1);
    }
  } else if (action === 'restart') {
    if (game.state === 'won' || game.state === 'gameover') startRun(Date.now() % 100000);
  } else if (action === 'mute') {
    const muted = toggleMute(game.audio);
    game.message = muted ? 'Sound off. (M to turn it back on.)' : 'Sound on.';
  }
}

function tick(dt) {
  game.elapsed += dt;
  handleAction();
  if (game.state !== 'playing') return;
  if (!game.shotMode) {
    game.runSeconds += dt;
    game.levelSeconds += dt;
    drainOil(game.lantern, dt);
  }
  const arrived = updatePlayer(game.player, game.maze, dt);
  if (arrived) {
    game.totalSteps += 1;
    oilForStep(game.lantern);
    revealAround(game.lantern, game.maze, game.player.px, game.player.py);
    onArrive(arrived.x, arrived.y);
  }
  // Held keys keep stepping while the player holds the direction.
  if (game.state === 'playing' && game.input.heldDir && !game.player.movingTo && game.player.path.length === 0) {
    game.onStepKey(game.input.heldDir);
  }
  if (lanternIsOut(game.lantern)) {
    game.totalExplored += game.lantern.explored.size;
    game.state = 'gameover';
    playGameOver(game.audio);
  }
}

function render() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#14101f';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  if (game.state === 'title') {
    drawTitleScreen(ctx, game);
    return;
  }
  drawTopBar(ctx, game);
  drawMaze(ctx, game);
  drawSidePanel(ctx, game);
  drawMinimap(ctx, game.maze, game.lantern, game.player);
  if (game.state === 'levelClear') drawLevelClear(ctx, game);
  else if (game.state === 'won') drawWinScreen(ctx, game);
  else if (game.state === 'gameover') drawGameOver(ctx, game);
}

function frame(now) {
  const dt = Math.min((now - frame.last) / 1000 || 0, 0.05);
  frame.last = now;
  tick(dt);
  render();
  requestAnimationFrame(frame);
}
frame.last = performance.now();

attachInput(game.input, canvas, game);

// A fresh maze behind the title screen, so the first paint already
// shows the game.
startLevel(0);
game.state = 'title';

const shot = readShotParams();
if (shot.shot) {
  game.baseSeed = shot.seed;
  startRun(shot.seed);
  applyShot(game, shot.shot);
  render();
} else {
  requestAnimationFrame(frame);
}

const status = document.getElementById('status');
if (status) status.textContent = 'Lantern Labyrinth: a maze game. Move with arrow keys or WASD, or click a tile.';

// Exposed for automated play-testing only: the live game object.
window.__lanternLabyrinth = game;
