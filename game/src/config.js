// Lantern Labyrinth: levels, palette and tuning in one place.
// Nothing here loads anything; it only names numbers and colours.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const HUD_HEIGHT = 56;
export const MAZE_X = 24;
export const MAZE_Y = 72;
export const MAZE_SIZE = 624;

// The right-hand panel: minimap, lantern gauge, run stats and help.
export const PANEL_X = 688;
export const PANEL_WIDTH = 568;

// One run is three levels. Each level grows the maze and adds a reason
// the next one is harder: more locked doors, more keys to hunt, more traps.
export const LEVELS = [
  {
    name: 'The Cellar Stairs',
    cols: 11,
    rows: 11,
    doors: 0,
    traps: 0,
    fireflies: 5,
    oilStart: 100,
    parSeconds: 90,
  },
  {
    name: 'The Sunken Gallery',
    cols: 15,
    rows: 15,
    doors: 1,
    traps: 3,
    fireflies: 8,
    oilStart: 100,
    parSeconds: 150,
  },
  {
    name: 'The Heart of the Dark',
    cols: 19,
    rows: 19,
    doors: 2,
    traps: 6,
    fireflies: 10,
    oilStart: 100,
    parSeconds: 220,
  },
];

export const OIL_DRAIN_PER_SECOND = 0.9;
export const OIL_PER_STEP = 0.15;
export const OIL_DEAD_END_COST = 5;
export const OIL_TRAP_COST = 12;
export const OIL_FIREFLY_GAIN = 18;

export const MOVE_SECONDS_PER_CELL = 0.11;
export const LIGHT_MIN_CELLS = 2.1;
export const LIGHT_MAX_CELLS = 4.4;

export const PALETTE = {
  page: '#14101f',
  panel: '#1d1730',
  panelEdge: '#3a2f5e',
  floor: '#2a2140',
  floorLit: '#3d2f5c',
  floorSeen: '#241c38',
  wall: '#4b3a6e',
  wallTop: '#6b5296',
  wallEdge: '#2c2145',
  gridLine: '#1a1428',
  player: '#ffd97a',
  playerCloak: '#e8a34c',
  lanternGlow: '#ffcf5e',
  exitGate: '#7dffb0',
  exitGlow: '#2fe88a',
  firefly: '#ffe066',
  key: '#ffd24a',
  door: '#8a6d3b',
  doorBar: '#5c4520',
  trap: '#7a3b4d',
  text: '#f2ead9',
  textDim: '#b3a8cc',
  textFaint: '#7d739e',
  danger: '#ff6b6b',
  ok: '#7dffb0',
  gold: '#ffd24a',
};

export function levelConfig(levelIndex) {
  return LEVELS[Math.min(levelIndex, LEVELS.length - 1)];
}

export function levelSeed(baseSeed, levelIndex) {
  return (baseSeed * 31 + levelIndex * 7919 + 101) >>> 0;
}
