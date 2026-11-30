import { AVATAR_PARTS } from '../../../shared/avatar.js';

const INK = '#2b2b2b';

export function cycleAvatarPart(avatar, key, direction = 1) {
  const values = AVATAR_PARTS[key];
  if (!values) return avatar;
  const index = values.indexOf(avatar[key]);
  const next = (index + direction + values.length) % values.length;
  return { ...avatar, [key]: values[next] };
}

export function drawAvatar(ctx, config, x, y, options = {}) {
  const scale = options.scale || 2;
  const direction = options.direction || 'down';
  const frame = options.frame || 0;
  const sitting = Boolean(options.sitting);
  const moving = Boolean(options.moving);
  const walk = moving ? Math.sin(frame * Math.PI / 4) : 0;
  const bob = moving ? Math.abs(Math.sin(frame * Math.PI / 4)) : 0;

  const left = Math.round(x - 9 * scale);
  const top = Math.round(y - 15 * scale - (sitting ? 2 * scale : 0) - bob * scale);
  const p = (cx, cy, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(left + Math.round(cx * scale), top + Math.round(cy * scale), w * scale, h * scale);
  };

  ctx.fillStyle = 'rgba(16, 40, 30, 0.2)';
  ctx.beginPath();
  ctx.ellipse(Math.round(x), Math.round(y), 8 * scale, 2.5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  const leg = Math.round(walk);
  p(4 + leg, 11, 3, 3, config.pants);
  p(10 - leg, 11, 3, 3, config.pants);
  p(4 + leg, 13, 3, 1, config.shoes);
  p(10 - leg, 13, 3, 1, config.shoes);

  p(4, 6, 10, 6, config.shirt);
  p(3, 7, 2, 4, config.shirt);
  p(13, 7, 2, 4, config.shirt);
  p(3, 10, 2, 2, config.skin);
  p(13, 10, 2, 2, config.skin);
  p(4, 11, 10, 1, 'rgba(0,0,0,0.08)');

  p(4, 1, 10, 6, config.skin);

  const style = config.hairStyle;
  const hair = config.hairColor;
  if (direction === 'up') {
    p(4, 0, 10, 7, hair);
    if (style === 'bun') p(7, -2, 4, 3, hair);
    if (style === 'spiky') {
      p(5, -1, 2, 2, hair);
      p(8, -2, 2, 3, hair);
      p(11, -1, 2, 2, hair);
    }
  } else {
    if (style === 'short') {
      p(4, 0, 10, 3, hair);
      p(3, 2, 2, 2, hair);
      p(13, 2, 2, 2, hair);
    } else if (style === 'bun') {
      p(4, 0, 10, 3, hair);
      p(7, -2, 4, 3, hair);
      p(3, 2, 2, 3, hair);
      p(13, 2, 2, 3, hair);
    } else if (style === 'long') {
      p(3, 0, 12, 3, hair);
      p(3, 2, 2, 9, hair);
      p(13, 2, 2, 9, hair);
    } else if (style === 'spiky') {
      p(4, 1, 10, 2, hair);
      p(5, 0, 2, 1, hair);
      p(8, -1, 2, 2, hair);
      p(11, 0, 2, 1, hair);
    } else if (style === 'curls') {
      p(3, 0, 12, 2, hair);
      p(3, 1, 3, 3, hair);
      p(8, 0, 3, 3, hair);
      p(13, 1, 2, 3, hair);
    }
  }

  if (direction === 'down' || direction === 'left' || direction === 'right') {
    const eyeShift = direction === 'left' ? -1 : direction === 'right' ? 1 : 0;
    const eyes = config.eyes;
    if (eyes === 'happy') {
      p(6 + eyeShift, 4, 2, 1, INK);
      if (direction === 'down') p(11, 4, 2, 1, INK);
    } else if (eyes === 'wink') {
      p(6 + eyeShift, 3, 2, 2, INK);
      if (direction === 'down') p(11, 4, 2, 1, INK);
    } else if (eyes === 'glasses') {
      p(6 + eyeShift, 3, 2, 2, INK);
      if (direction === 'down') p(11, 3, 2, 2, INK);
      p(5, 3, 1, 2, '#334155');
      p(8, 4, 2, 1, '#334155');
      p(13, 3, 1, 2, '#334155');
    } else {
      p(6 + eyeShift, 3, 2, 2, INK);
      if (direction === 'down') p(11, 3, 2, 2, INK);
    }

    if (config.expression === 'excited') p(8 + eyeShift, 5, 3, 2, '#a34a4a');
    else if (config.expression === 'neutral') p(8 + eyeShift, 5, 3, 1, '#8a6a5a');
    else p(8 + eyeShift, 5, 3, 1, '#a34a4a');
  }

  const accessory = config.accessory;
  if (accessory === 'hat') {
    p(4, -1, 10, 2, config.shirt);
    p(2, 1, 14, 1, config.shirt);
  } else if (accessory === 'scarf') {
    p(4, 6, 10, 2, '#e2503f');
    p(12, 8, 2, 3, '#e2503f');
  } else if (accessory === 'flower') {
    p(12, 1, 2, 2, '#ff7aa8');
    p(13, 2, 1, 1, '#ffe08a');
  } else if (accessory === 'headphones') {
    p(3, 2, 2, 5, '#334155');
    p(13, 2, 2, 5, '#334155');
    p(4, 0, 10, 1, '#334155');
  }

  if (options.speaking) {
    ctx.strokeStyle = '#43d18a';
    ctx.lineWidth = Math.max(1, scale * 0.6);
    ctx.beginPath();
    ctx.arc(x, top - 4 * scale, 7 * scale, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
}
