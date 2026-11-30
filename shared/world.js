import { TILE_SIZE, WORLD_COLS, WORLD_ROWS } from './constants.js';

export const TILES = {
  GRASS: '.',
  PATH: 'p',
  WATER: 'w',
  SAND: 's',
  FLOOR: 'f',
  WALL: '#',
  BUILDING: 'b',
  DOOR: 'd',
  FLOWER: '*'
};

const SOLID_TILES = new Set([TILES.WATER, TILES.WALL, TILES.BUILDING]);

export function isSolidTile(tile) {
  return SOLID_TILES.has(tile);
}

function blankGrid() {
  return Array.from({ length: WORLD_ROWS }, () => Array(WORLD_COLS).fill(TILES.GRASS));
}

function fillRect(grid, x, y, w, h, tile) {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      if (grid[yy] && grid[yy][xx] !== undefined) grid[yy][xx] = tile;
    }
  }
}

function outline(grid, x, y, w, h, tile) {
  fillRect(grid, x, y, w, 1, tile);
  fillRect(grid, x, y + h - 1, w, 1, tile);
  fillRect(grid, x, y, 1, h, tile);
  fillRect(grid, x + w - 1, y, 1, h, tile);
}

function fillEllipse(grid, cx, cy, rx, ry, tile) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1 && grid[y] && grid[y][x] !== undefined) grid[y][x] = tile;
    }
  }
}

function hash(x, y) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function makeObject(id, type, tx, ty, data = {}) {
  return {
    id,
    type,
    tx,
    ty,
    x: tx * TILE_SIZE + TILE_SIZE / 2,
    y: ty * TILE_SIZE + TILE_SIZE / 2,
    radius: data.radius || 42,
    solid: Boolean(data.solid),
    ...data
  };
}

function buildGrid() {
  const grid = blankGrid();

  outline(grid, 0, 0, WORLD_COLS, WORLD_ROWS, TILES.WALL);

  // Central plaza and connecting paths.
  fillRect(grid, 26, 18, 12, 12, TILES.PATH);
  fillRect(grid, 30, 4, 4, 14, TILES.PATH);
  fillRect(grid, 14, 25, 16, 3, TILES.PATH);
  fillRect(grid, 38, 25, 8, 3, TILES.PATH);
  fillRect(grid, 30, 30, 4, 8, TILES.PATH);
  fillRect(grid, 44, 25, 10, 3, TILES.PATH);
  fillRect(grid, 52, 18, 3, 9, TILES.PATH);
  fillRect(grid, 34, 12, 13, 3, TILES.PATH);
  fillRect(grid, 14, 28, 4, 10, TILES.PATH);
  fillRect(grid, 12, 36, 3, 3, TILES.PATH);
  fillRect(grid, 8, 40, 3, 2, TILES.PATH);
  fillRect(grid, 17, 40, 6, 2, TILES.PATH);

  // Park pond.
  fillEllipse(grid, 10, 10, 4, 3, TILES.WATER);

  // Café building (upper right) with two doors.
  fillRect(grid, 46, 4, 14, 14, TILES.FLOOR);
  outline(grid, 46, 4, 14, 14, TILES.BUILDING);
  grid[17][53] = TILES.DOOR;
  grid[13][46] = TILES.DOOR;

  // Cottages (lower left).
  fillRect(grid, 5, 33, 8, 7, TILES.FLOOR);
  outline(grid, 5, 33, 8, 7, TILES.BUILDING);
  grid[39][9] = TILES.DOOR;

  fillRect(grid, 17, 35, 7, 6, TILES.FLOOR);
  outline(grid, 17, 35, 7, 6, TILES.BUILDING);
  grid[40][20] = TILES.DOOR;

  // Beach and shoreline.
  fillRect(grid, 44, 32, 16, 12, TILES.SAND);
  fillRect(grid, 44, 43, 16, 4, TILES.WATER);

  // Plaza fountain.
  fillEllipse(grid, 32, 24, 2, 2, TILES.WATER);

  // Deterministic flower clusters on grass.
  for (let y = 2; y < WORLD_ROWS - 2; y++) {
    for (let x = 2; x < WORLD_COLS - 2; x++) {
      if (grid[y][x] === TILES.GRASS && hash(x, y) > 0.94) grid[y][x] = TILES.FLOWER;
    }
  }

  return grid;
}

function buildObjects() {
  const objects = [];

  for (const [id, type, tx, ty] of [
    ['tree-p1', 'tree', 7, 6], ['tree-p2', 'tree', 16, 5], ['tree-p3', 'tree', 20, 12],
    ['tree-p4', 'tree', 8, 17], ['tree-p5', 'tree', 24, 16], ['tree-p6', 'tree', 41, 32],
    ['tree-p7', 'tree', 60, 21], ['tree-p8', 'tree', 4, 28]
  ]) objects.push(makeObject(id, type, tx, ty, { radius: 26, solid: true }));

  for (const [id, tx, ty] of [
    ['bench-park-1', 14, 14], ['bench-park-2', 18, 8], ['bench-plaza-1', 25, 21],
    ['bench-plaza-2', 39, 27], ['bench-path', 22, 26]
  ]) objects.push(makeObject(id, 'bench', tx, ty, { radius: 40 }));

  for (const [id, tx, ty] of [
    ['cafe-table-1', 50, 8], ['cafe-table-2', 56, 8], ['cafe-table-3', 50, 14], ['cafe-table-4', 56, 14]
  ]) objects.push(makeObject(id, 'table', tx, ty, { radius: 34, solid: true }));

  for (const [id, tx, ty] of [
    ['cafe-chair-1', 48, 8], ['cafe-chair-2', 52, 8], ['cafe-chair-3', 50, 6], ['cafe-chair-4', 50, 10],
    ['cafe-chair-5', 54, 14], ['cafe-chair-6', 58, 14], ['cafe-chair-7', 56, 12], ['cafe-chair-8', 56, 16]
  ]) objects.push(makeObject(id, 'chair', tx, ty, { radius: 32 }));

  for (const [id, tx, ty] of [
    ['palm-1', 47, 35], ['palm-2', 57, 37], ['palm-3', 50, 41], ['palm-4', 58, 34]
  ]) objects.push(makeObject(id, 'palm', tx, ty, { radius: 22, solid: true }));

  objects.push(makeObject('sign-plaza', 'sign', 29, 17, { radius: 36, label: 'Town Plaza' }));
  objects.push(makeObject('sign-beach', 'sign', 46, 28, { radius: 36, label: 'Sunny Beach' }));
  objects.push(makeObject('fountain', 'fountain', 32, 24, { radius: 64, solid: true }));

  objects.push(makeObject('door-cafe', 'door', 53, 17, {
    radius: 42, label: 'The Cozy Café',
    enter: { x: 53 * TILE_SIZE + 16, y: 16 * TILE_SIZE + 16 },
    exit: { x: 53 * TILE_SIZE + 16, y: 18 * TILE_SIZE + 16 }
  }));
  objects.push(makeObject('door-cafe-side', 'door', 46, 13, {
    radius: 42, label: 'The Cozy Café',
    enter: { x: 47 * TILE_SIZE + 16, y: 13 * TILE_SIZE + 16 },
    exit: { x: 45 * TILE_SIZE + 16, y: 13 * TILE_SIZE + 16 }
  }));
  objects.push(makeObject('door-house-1', 'door', 9, 39, {
    radius: 42, label: 'Cottage',
    enter: { x: 9 * TILE_SIZE + 16, y: 38 * TILE_SIZE + 16 },
    exit: { x: 9 * TILE_SIZE + 16, y: 40 * TILE_SIZE + 16 }
  }));
  objects.push(makeObject('door-house-2', 'door', 20, 40, {
    radius: 42, label: 'Cottage',
    enter: { x: 20 * TILE_SIZE + 16, y: 39 * TILE_SIZE + 16 },
    exit: { x: 20 * TILE_SIZE + 16, y: 41 * TILE_SIZE + 16 }
  }));

  return objects;
}

export const WORLD = {
  cols: WORLD_COLS,
  rows: WORLD_ROWS,
  tileSize: TILE_SIZE,
  width: WORLD_COLS * TILE_SIZE,
  height: WORLD_ROWS * TILE_SIZE,
  grid: buildGrid(),
  objects: buildObjects()
};

export const OBJECTS_BY_ID = new Map(WORLD.objects.map((object) => [object.id, object]));

export function tileAt(x, y) {
  const tx = Math.floor(x / TILE_SIZE);
  const ty = Math.floor(y / TILE_SIZE);
  if (tx < 0 || ty < 0 || tx >= WORLD_COLS || ty >= WORLD_ROWS) return TILES.WALL;
  return WORLD.grid[ty][tx];
}

export function spawnPoints() {
  return [
    { x: 32 * TILE_SIZE + 16, y: 28 * TILE_SIZE + 16 },
    { x: 28 * TILE_SIZE + 16, y: 22 * TILE_SIZE + 16 },
    { x: 36 * TILE_SIZE + 16, y: 22 * TILE_SIZE + 16 },
    { x: 32 * TILE_SIZE + 16, y: 20 * TILE_SIZE + 16 },
    { x: 26 * TILE_SIZE + 16, y: 26 * TILE_SIZE + 16 },
    { x: 38 * TILE_SIZE + 16, y: 26 * TILE_SIZE + 16 }
  ];
}
