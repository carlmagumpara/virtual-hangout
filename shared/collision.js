import { TILE_SIZE, WORLD_WIDTH, WORLD_HEIGHT, PLAYER_RADIUS } from './constants.js';
import { isSolidTile } from './world.js';

export function isBlocked(x, y, radius = PLAYER_RADIUS, world = null) {
  if (x - radius < 0 || y - radius < 0 || x + radius > WORLD_WIDTH || y + radius > WORLD_HEIGHT) return true;

  const minTx = Math.floor((x - radius) / TILE_SIZE);
  const maxTx = Math.floor((x + radius) / TILE_SIZE);
  const minTy = Math.floor((y - radius) / TILE_SIZE);
  const maxTy = Math.floor((y + radius) / TILE_SIZE);
  const grid = world && world.grid ? world.grid : null;

  if (grid) {
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const row = grid[ty];
        if (!row || row[tx] === undefined || !isSolidTile(row[tx])) continue;
        const left = tx * TILE_SIZE;
        const top = ty * TILE_SIZE;
        const closestX = Math.max(left, Math.min(x, left + TILE_SIZE));
        const closestY = Math.max(top, Math.min(y, top + TILE_SIZE));
        const dx = x - closestX;
        const dy = y - closestY;
        if (dx * dx + dy * dy < radius * radius) return true;
      }
    }
  }

  if (world && world.objects) {
    for (const object of world.objects) {
      if (!object.solid) continue;
      const dx = x - object.x;
      const dy = y - object.y;
      const combined = radius + (object.blockRadius || 12);
      if (dx * dx + dy * dy < combined * combined) return true;
    }
  }

  return false;
}

export function moveWithCollision(x, y, dx, dy, radius = PLAYER_RADIUS, world = null) {
  let nx = Math.max(radius, Math.min(WORLD_WIDTH - radius, x + dx));
  let ny = Math.max(radius, Math.min(WORLD_HEIGHT - radius, y + dy));
  let blockedX = false;
  let blockedY = false;

  if (isBlocked(nx, y, radius, world)) {
    nx = x;
    blockedX = true;
  }
  if (isBlocked(nx, ny, radius, world)) {
    ny = y;
    blockedY = true;
  }

  return { x: nx, y: ny, blockedX, blockedY };
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
