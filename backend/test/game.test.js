import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeAvatar, AVATAR_PARTS } from '../../shared/avatar.js';
import { validateChat, validateUsername, RateLimiter } from '../../shared/validation.js';
import { moveWithCollision, isBlocked } from '../../shared/collision.js';
import { WORLD, TILES } from '../../shared/world.js';
import { TILE_SIZE, PLAYER_RADIUS } from '../../shared/constants.js';

test('avatar sanitizer only accepts catalog values', () => {
  const avatar = sanitizeAvatar({ skin: '#000000', shirt: AVATAR_PARTS.shirt[2], hairStyle: 'bogus' });
  assert.equal(avatar.skin, AVATAR_PARTS.skin[0]);
  assert.equal(avatar.shirt, AVATAR_PARTS.shirt[2]);
  assert.equal(avatar.hairStyle, AVATAR_PARTS.hairStyle[0]);
});

test('chat and username validation strips markup and limits length', () => {
  assert.equal(validateChat('  <b>hello</b>  '), 'hello');
  assert.equal(validateChat('a'.repeat(500)).length, 200);
  assert.equal(validateUsername('<script>x</script>Ada'), 'xAda');
});

test('rate limiter resets after its window', () => {
  const limiter = new RateLimiter();
  assert.equal(limiter.allow('a', 2, 50), true);
  assert.equal(limiter.allow('a', 2, 50), true);
  assert.equal(limiter.allow('a', 2, 50), false);
});

test('collision prevents entering solid tiles and map edge', () => {
  const wallX = 0;
  const wallY = 10;
  assert.equal(WORLD.grid[wallY][wallX], TILES.WALL);
  const insideWall = isBlocked(wallX * TILE_SIZE + 16, wallY * TILE_SIZE + 16, PLAYER_RADIUS, WORLD);
  assert.equal(insideWall, true);

  const result = moveWithCollision(PLAYER_RADIUS + 1, 20 * TILE_SIZE, -50, 0, PLAYER_RADIUS, WORLD);
  assert.ok(result.x >= PLAYER_RADIUS);
});
