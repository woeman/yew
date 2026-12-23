// Tile types. Each map is a list of strings; every character is one tile.
// walk: enemies can move here. build: player can place units here.
// speed: movement multiplier. height: gives archers range (+0.6 tiles per level).
// mud: tile churns into mud when wet and trampled.
export const TILES = {
  '.': { name: 'Ploughland', walk: true, build: true, speed: 1, mud: true, color: '#4a3a28' },
  ',': { name: 'Grass', walk: true, build: true, speed: 1, mud: true, color: '#45462e' },
  'T': { name: 'Wood', walk: false, build: false, color: '#262b1d', tall: true },
  'v': { name: 'Valley floor', walk: true, build: false, speed: 1, mud: true, color: '#8a6840' },
  '/': { name: 'Slope', walk: false, build: true, height: 1, color: '#5f6a3c' },
  '^': { name: 'Ridge', walk: false, build: true, height: 2, color: '#7d8a4c' },
  'a': { name: 'Ascent', walk: true, build: false, speed: 0.55, mud: true, height: 1, color: '#a78452' },
  'w': { name: 'Water', walk: false, build: false, color: '#3d5560', water: true },
  '~': { name: 'Ford', walk: true, build: false, speed: 0.45, color: '#55707a', water: true },
  'x': { name: 'Marsh', walk: true, build: false, speed: 0.5, mud: true, color: '#45503d' },
  'H': { name: 'Hedge', walk: false, build: true, height: 1, color: '#3d5226', tall: true },
  '=': { name: 'Road', walk: true, build: false, speed: 1.2, color: '#c4a574' },
  '#': { name: 'Town wall', walk: true, build: false, height: 2, color: '#8b8576', wall: true },
  'G': { name: 'Gate', walk: true, build: false, color: '#6d5a3d', gate: true },
  'r': { name: 'Rampart', walk: true, build: true, height: 1, color: '#77705f' },
  '_': { name: 'Street', walk: true, build: false, speed: 1, color: '#6f6656' },
  'h': { name: 'Houses', walk: false, build: false, color: '#4d3f33', tall: true },
  'R': { name: 'Rubble', walk: true, build: false, speed: 0.6, color: '#7d776a' },
  // Special tiles. S/L/B are spawn points (L = flank, B = rear). E is the line you defend.
  'S': { name: 'Approach', walk: true, build: false, speed: 1, spawn: 'main', color: '#55573a' },
  'L': { name: 'Flank', walk: true, build: false, speed: 1, spawn: 'flank', color: '#55573a' },
  'B': { name: 'Rear', walk: true, build: false, speed: 1, spawn: 'rear', color: '#55573a' },
  'E': { name: 'Your line', walk: true, build: false, speed: 1, goal: true, color: '#6a5d48' },
};
