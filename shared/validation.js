import { sanitizeAvatar } from './avatar.js';
import { MAX_USERNAME_LENGTH, MAX_CHAT_LENGTH, CHAT_CHANNELS, EMOTES } from './constants.js';

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;

export function validateUsername(value) {
  if (typeof value !== 'string') return '';
  const cleaned = value.replace(CONTROL_CHARS, '').replace(/<[^>]*>/g, '').trim();
  return cleaned.slice(0, MAX_USERNAME_LENGTH) || 'Guest';
}

export function validateChat(value) {
  if (typeof value !== 'string') return '';
  const cleaned = value.replace(CONTROL_CHARS, ' ').replace(/<[^>]*>/g, '').trim();
  return cleaned.slice(0, MAX_CHAT_LENGTH);
}

export function validateChannel(value) {
  return CHAT_CHANNELS.includes(value) ? value : 'world';
}

export function validateEmote(value) {
  return EMOTES.includes(value) ? value : null;
}

export function validateAvatar(value) {
  return sanitizeAvatar(value);
}

export function validateVector(dx, dy) {
  const x = Number(dx);
  const y = Number(dy);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return { dx: 0, dy: 0 };
  const length = Math.hypot(x, y);
  if (length < 0.01) return { dx: 0, dy: 0 };
  if (length > 1) return { dx: x / length, dy: y / length };
  return { dx: x, dy: y };
}

export function validateId(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 80 ? value : null;
}

export class RateLimiter {
  constructor() {
    this.buckets = new Map();
  }

  allow(key, limit, windowMs) {
    const now = Date.now();
    const bucket = this.buckets.get(key);
    if (!bucket || now - bucket.start >= windowMs) {
      this.buckets.set(key, { start: now, count: 1 });
      return true;
    }
    if (bucket.count >= limit) return false;
    bucket.count += 1;
    return true;
  }

  remove(key) {
    this.buckets.delete(key);
  }

  dispose() {
    this.buckets.clear();
  }
}
