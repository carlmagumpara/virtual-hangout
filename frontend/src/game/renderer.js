import { WORLD, TILES } from '../../../shared/world.js';
import { TILE_SIZE, WORLD_WIDTH, WORLD_HEIGHT, INTERP_MS } from '../../../shared/constants.js';
import { drawAvatar } from './avatarRenderer.js';

const EMOTE_ICONS = {
  wave: '👋', dance: '💃', laugh: '😂', clap: '👏',
  heart: '💚', cheer: '🎉', sleep: '😴', sit: '🪑'
};

function hash(x, y) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function createStaticLayer() {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_WIDTH;
  canvas.height = WORLD_HEIGHT;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  for (let ty = 0; ty < WORLD.rows; ty++) {
    for (let tx = 0; tx < WORLD.cols; tx++) {
      const tile = WORLD.grid[ty][tx];
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;
      const variation = hash(tx, ty);

      if (tile === TILES.GRASS || tile === TILES.FLOWER) {
        ctx.fillStyle = variation > 0.5 ? '#7cbd70' : '#82c275';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.fillRect(px + 4, py + 6, 3, 2);
        ctx.fillRect(px + 20, py + 18, 2, 2);
        if (tile === TILES.FLOWER) {
          const colors = ['#ffd166', '#ff8fa3', '#c8b6ff', '#ffffff'];
          ctx.fillStyle = colors[Math.floor(variation * colors.length) % colors.length];
          ctx.fillRect(px + 12, py + 12, 4, 4);
          ctx.fillStyle = '#fff3b0';
          ctx.fillRect(px + 13, py + 13, 2, 2);
        }
      } else if (tile === TILES.PATH) {
        ctx.fillStyle = variation > 0.5 ? '#d9c8a3' : '#d4c19a';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(120,96,62,0.12)';
        ctx.fillRect(px + 6, py + 9, 2, 2);
        ctx.fillRect(px + 22, py + 24, 2, 2);
        ctx.fillRect(px + 16, py + 4, 2, 1);
      } else if (tile === TILES.WATER) {
        ctx.fillStyle = variation > 0.5 ? '#4da9d6' : '#48a2cf';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(px + 4, py + 8, 12, 2);
        ctx.fillRect(px + 16, py + 20, 10, 2);
      } else if (tile === TILES.SAND) {
        ctx.fillStyle = variation > 0.5 ? '#eeddb0' : '#e9d6a5';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(180,150,100,0.18)';
        ctx.fillRect(px + 8, py + 20, 2, 1);
      } else if (tile === TILES.FLOOR) {
        ctx.fillStyle = '#c49c6c';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(96,66,38,0.22)';
        ctx.fillRect(px, py + 10, TILE_SIZE, 1);
        ctx.fillRect(px + (variation > 0.5 ? 10 : 22), py, 1, TILE_SIZE);
      } else if (tile === TILES.WALL || tile === TILES.BUILDING) {
        ctx.fillStyle = tile === TILES.WALL ? '#6d5540' : '#8a6948';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(px, py + 15, TILE_SIZE, 1);
        ctx.fillRect(px + (variation > 0.5 ? 8 : 24), py, 1, 15);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(px + 1, py + 1, TILE_SIZE - 2, 2);
      } else if (tile === TILES.DOOR) {
        ctx.fillStyle = '#a9763f';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#7d532d';
        ctx.fillRect(px + 4, py + 2, 24, 30);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(px + 23, py + 17, 3, 3);
      }
    }
  }

  const lamps = [
    [27, 19], [37, 19], [27, 29], [37, 29], [31, 6], [31, 16],
    [16, 26], [42, 26], [53, 20], [21, 29]
  ];
  for (const [tx, ty] of lamps) {
    const px = tx * TILE_SIZE + TILE_SIZE / 2;
    const py = ty * TILE_SIZE + TILE_SIZE / 2;
    ctx.fillStyle = '#4a3b30';
    ctx.fillRect(px - 1, py - 18, 3, 20);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(px - 4, py - 25, 9, 8);
    ctx.fillStyle = 'rgba(255,220,150,0.14)';
    ctx.beginPath();
    ctx.arc(px, py - 21, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  return canvas;
}

export function createCamera() {
  return { x: 0, y: 0, initialized: false };
}

export function updateCamera(camera, target, viewW, viewH, dt, reducedMotion = false) {
  const maxX = Math.max(0, WORLD_WIDTH - viewW);
  const maxY = Math.max(0, WORLD_HEIGHT - viewH);
  const desiredX = maxX === 0 ? (WORLD_WIDTH - viewW) / 2 : target.x - viewW / 2;
  const desiredY = maxY === 0 ? (WORLD_HEIGHT - viewH) / 2 : target.y - viewH / 2;
  if (!camera.initialized || reducedMotion) {
    camera.x = desiredX;
    camera.y = desiredY;
    camera.initialized = true;
  } else {
    const factor = Math.min(1, dt * 7);
    camera.x += (desiredX - camera.x) * factor;
    camera.y += (desiredY - camera.y) * factor;
  }
  camera.x = Math.max(0, Math.min(maxX, camera.x));
  camera.y = Math.max(0, Math.min(maxY, camera.y));
  return camera;
}

export function screenToWorld(camera, screenX, screenY) {
  return { x: screenX + camera.x, y: screenY + camera.y };
}

export function getInterpolatedPosition(player, now) {
  const buffer = player.buffer;
  if (!buffer || buffer.length === 0) return { x: player.x, y: player.y };
  const targetTime = now - INTERP_MS;
  if (buffer.length === 1) return { x: buffer[0].x, y: buffer[0].y };
  for (let i = 0; i < buffer.length - 1; i++) {
    const a = buffer[i];
    const b = buffer[i + 1];
    if (a.t <= targetTime && targetTime <= b.t) {
      const ratio = (targetTime - a.t) / Math.max(1, b.t - a.t);
      return {
        x: a.x + (b.x - a.x) * ratio,
        y: a.y + (b.y - a.y) * ratio
      };
    }
  }
  return { x: buffer[buffer.length - 1].x, y: buffer[buffer.length - 1].y };
}

function drawObject(ctx, object, state, isNear) {
  const { x, y } = object;
  if (isNear) {
    ctx.strokeStyle = 'rgba(255, 240, 170, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (object.type === 'tree' || object.type === 'palm') {
    ctx.fillStyle = '#7a5433';
    ctx.fillRect(x - 3, y - 8, 6, 12);
    if (object.type === 'palm') {
      ctx.fillStyle = '#2f9e63';
      for (const [dx, dy] of [[-12, -10], [12, -10], [-7, -16], [7, -16], [0, -20]]) {
        ctx.fillRect(x + dx - 4, y + dy, 9, 4);
      }
    } else {
      ctx.fillStyle = '#2f8f57';
      ctx.fillRect(x - 12, y - 26, 24, 14);
      ctx.fillStyle = '#3aa465';
      ctx.fillRect(x - 9, y - 30, 18, 8);
      ctx.fillStyle = '#57bb74';
      ctx.fillRect(x - 5, y - 27, 7, 4);
    }
  } else if (object.type === 'bench') {
    ctx.fillStyle = '#8a5b35';
    ctx.fillRect(x - 14, y - 6, 28, 6);
    ctx.fillStyle = '#6d4529';
    ctx.fillRect(x - 14, y - 14, 28, 6);
    ctx.fillStyle = '#4a3b30';
    ctx.fillRect(x - 12, y, 3, 7);
    ctx.fillRect(x + 9, y, 3, 7);
    if (state?.occupantName) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 10px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.occupantName, x, y - 18);
    }
  } else if (object.type === 'chair') {
    ctx.fillStyle = state?.occupant ? '#a06a3c' : '#c48850';
    ctx.fillRect(x - 7, y - 8, 14, 12);
    ctx.fillStyle = '#8a5b35';
    ctx.fillRect(x - 7, y - 14, 14, 5);
  } else if (object.type === 'table') {
    ctx.fillStyle = '#9c6b3d';
    ctx.beginPath();
    ctx.ellipse(x, y - 4, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff4e0';
    ctx.fillRect(x - 3, y - 9, 6, 5);
    ctx.fillStyle = '#ef8a8a';
    ctx.fillRect(x - 2, y - 11, 4, 2);
  } else if (object.type === 'sign') {
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(x - 2, y - 14, 4, 14);
    ctx.fillStyle = '#e8c98a';
    ctx.fillRect(x - 15, y - 26, 30, 13);
    ctx.strokeStyle = '#8a5b35';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 15, y - 26, 30, 13);
    ctx.fillStyle = '#5b4029';
    ctx.font = 'bold 8px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(object.label || '', x, y - 17);
  } else if (object.type === 'fountain') {
    ctx.fillStyle = '#b9c7c9';
    ctx.beginPath();
    ctx.ellipse(x, y, 30, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f9cc7';
    ctx.beginPath();
    ctx.ellipse(x, y, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9dff5';
    ctx.fillRect(x - 2, y - 18, 4, 14);
    ctx.fillRect(x - 6, y - 8, 12, 3);
  } else if (object.type === 'door') {
    ctx.fillStyle = 'rgba(255,209,102,0.28)';
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 11, y - 14, 22, 28);
  }
}

function drawLabel(ctx, name, x, y, speaking) {
  ctx.font = 'bold 12px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  const width = Math.max(34, ctx.measureText(name).width + 14);
  ctx.fillStyle = speaking ? 'rgba(43,160,110,0.88)' : 'rgba(23,58,50,0.78)';
  roundRect(ctx, x - width / 2, y, width, 18, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(name, x, y + 13);
}

function drawBubble(ctx, text, x, y) {
  ctx.font = '12px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  const lines = [];
  let current = '';
  for (const word of String(text).split(' ')) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > 130 && current) {
      lines.push(current);
      current = word;
    } else current = candidate;
  }
  if (current) lines.push(current);
  const shown = lines.slice(0, 3);
  const height = shown.length * 15 + 10;
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  roundRect(ctx, x - 78, y - height, 156, height, 10);
  ctx.fill();
  ctx.fillStyle = '#204a3e';
  shown.forEach((line, index) => ctx.fillText(line, x, y - height + 17 + index * 15, 144));
}

export function renderScene(ctx, options) {
  const {
    layer, camera, width, height, players, objectStates,
    bubbles, speakingIds, interactionId, now, showNames, scale = 1
  } = options;

  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(layer, Math.round(-camera.x), Math.round(-camera.y));

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  const nearbyObject = interactionId ? WORLD.objects.find((item) => item.id === interactionId) : null;
  const sortedObjects = [...WORLD.objects].sort((a, b) => a.y - b.y);
  for (const object of sortedObjects) {
    drawObject(ctx, object, objectStates.get(object.id), Boolean(nearbyObject && nearbyObject.id === object.id));
  }

  const frame = Math.floor(now / 130) % 8;
  const entities = players.map((player) => ({
    player,
    x: player.isSelf ? player.x : getInterpolatedPosition(player, now).x,
    y: player.isSelf ? player.y : getInterpolatedPosition(player, now).y,
    renderX: player.isSelf ? player.x : (player.renderX ?? player.x),
    renderY: player.isSelf ? player.y : (player.renderY ?? player.y)
  })).sort((a, b) => a.y - b.y);

  for (const entity of entities) {
    const player = entity.player;
    const targetX = entity.x;
    const targetY = entity.y;
    const smooth = player.isSelf ? 1 : 0.28;
    player.renderX = (player.renderX ?? targetX) + (targetX - (player.renderX ?? targetX)) * smooth;
    player.renderY = (player.renderY ?? targetY) + (targetY - (player.renderY ?? targetY)) * smooth;
    const rx = player.renderX;
    const ry = player.renderY;

    const speaking = speakingIds.includes(player.id);
    drawAvatar(ctx, player.avatar, rx, ry, {
      direction: player.dir,
      frame,
      moving: player.moving,
      sitting: player.sitting,
      speaking
    });

    const emoteAge = now - (player.emoteAt || 0);
    if (player.emote && emoteAge >= 0 && emoteAge < 2600) {
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.max(0, 1 - emoteAge / 2600);
      ctx.fillText(EMOTE_ICONS[player.emote] || '✨', rx, ry - 42 - emoteAge / 90);
      ctx.globalAlpha = 1;
    }

    if (showNames) drawLabel(ctx, player.username || 'Guest', rx, ry - 34, speaking);
    const bubble = bubbles.get(player.id);
    if (bubble && now - bubble.at < 9000) drawBubble(ctx, bubble.text, rx, ry - (showNames ? 56 : 38));
  }

  ctx.restore();
}
