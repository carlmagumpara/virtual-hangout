import { DEFAULT_AVATAR, sanitizeAvatar } from '../../../shared/avatar.js';

const KEY = 'virtual-hangout:v1';
const MAX_CHARACTERS = 24;

const DEFAULTS = {
  version: 1,
  username: '',
  usernames: [],
  characters: [],
  activeCharacterId: null,
  settings: {
    audio: true,
    sfx: true,
    showNames: true,
    showMinimap: true,
    reducedMotion: false,
    pushToTalk: false,
    voiceVolume: 0.9,
    micVolume: 1
  },
  social: { mutedNames: [], blockedNames: [] }
};

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1) return { ...DEFAULTS };
    return {
      ...DEFAULTS,
      ...parsed,
      settings: { ...DEFAULTS.settings, ...(parsed.settings || {}) },
      social: { ...DEFAULTS.social, ...(parsed.social || {}) },
      characters: Array.isArray(parsed.characters) ? parsed.characters.slice(0, MAX_CHARACTERS) : [],
      usernames: Array.isArray(parsed.usernames) ? parsed.usernames.slice(0, 20) : []
    };
  } catch {
    return { ...DEFAULTS };
  }
}

function write(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage may be unavailable (private mode / quota). The app still works in memory.
  }
  return data;
}

export function loadProfile() {
  const data = read();
  return {
    ...data,
    characters: data.characters.map((character) => ({
      id: character.id,
      name: String(character.name || 'Character').slice(0, 24),
      avatar: sanitizeAvatar(character.avatar),
      createdAt: character.createdAt || Date.now(),
      updatedAt: character.updatedAt || Date.now()
    }))
  };
}

export function saveProfile(patch) {
  return write({ ...read(), ...patch });
}

export function rememberUsername(name) {
  const trimmed = String(name || '').trim().slice(0, 18);
  const data = read();
  data.username = trimmed;
  if (trimmed) data.usernames = [trimmed, ...data.usernames.filter((item) => item !== trimmed)].slice(0, 20);
  return write(data);
}

export function saveSettings(patch) {
  const data = read();
  data.settings = { ...data.settings, ...patch };
  return write(data);
}

export function saveSocial(patch) {
  const data = read();
  data.social = { ...data.social, ...patch };
  return write(data);
}

export function makeCharacter(name, avatar) {
  return {
    id: `char-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: String(name || 'New character').slice(0, 24),
    avatar: sanitizeAvatar(avatar || DEFAULT_AVATAR),
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

export function upsertCharacter(character) {
  const data = read();
  const index = data.characters.findIndex((item) => item.id === character.id);
  if (index >= 0) data.characters[index] = { ...character, updatedAt: Date.now() };
  else if (data.characters.length < MAX_CHARACTERS) data.characters.push(character);
  else return { ...data, limitReached: true };
  data.activeCharacterId = character.id;
  return write(data);
}

export function deleteCharacter(id) {
  const data = read();
  data.characters = data.characters.filter((item) => item.id !== id);
  if (data.activeCharacterId === id) data.activeCharacterId = data.characters[0]?.id || null;
  return write(data);
}

export function setActiveCharacter(id) {
  return write({ ...read(), activeCharacterId: id });
}

export function clearProfile() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  return { ...DEFAULTS };
}

export function characterLimit() {
  return MAX_CHARACTERS;
}
