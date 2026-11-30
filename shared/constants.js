export const TILE_SIZE = 32;
export const WORLD_COLS = 64;
export const WORLD_ROWS = 48;
export const WORLD_WIDTH = WORLD_COLS * TILE_SIZE;
export const WORLD_HEIGHT = WORLD_ROWS * TILE_SIZE;

export const PLAYER_RADIUS = 11;
export const MOVE_SPEED = 168;

export const SERVER_TICK_MS = 50;
export const INPUT_HZ = 20;
export const INTERP_MS = 110;
export const NEARBY_RADIUS = 230;
export const VOICE_RADIUS = 300;

export const MAX_USERNAME_LENGTH = 18;
export const MAX_CHAT_LENGTH = 200;
export const CHAT_COOLDOWN_MS = 450;
export const EMOTE_COOLDOWN_MS = 700;

export const EMOTES = ['wave', 'dance', 'laugh', 'clap', 'heart', 'cheer', 'sleep', 'sit'];
export const CHAT_CHANNELS = ['world', 'nearby', 'private'];
export const INTERACT_COOLDOWN_MS = 250;

export const EVENTS = {
  JOIN: 'join',
  WELCOME: 'welcome',
  STATE_FULL: 'state:full',
  PLAYERS_MOVE: 'players:move',
  PLAYER_JOIN: 'player:join',
  PLAYER_LEAVE: 'player:leave',
  PLAYER_UPDATE: 'player:update',
  PLAYER_STATE: 'player:state',
  INPUT: 'input',
  CHAT_SEND: 'chat:send',
  CHAT_MESSAGE: 'chat:message',
  CHAT_TYPING: 'chat:typing',
  EMOTE: 'emote',
  INTERACT: 'interact',
  OBJECT_STATE: 'object:state',
  PROXIMITY: 'proximity',
  SOCIAL_BLOCK: 'social:block',
  ERROR: 'error',
  VOICE_TOGGLE: 'voice:toggle',
  VOICE_PRESENCE: 'voice:presence',
  VOICE_OFFER: 'voice:offer',
  VOICE_ANSWER: 'voice:answer',
  VOICE_ICE: 'voice:ice',
  VOICE_END: 'voice:end',
  VOICE_SIGNAL: 'voice:signal'
};
