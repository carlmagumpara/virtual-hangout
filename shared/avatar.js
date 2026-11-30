export const AVATAR_PARTS = {
  skin: ['#f4cba6', '#e8b287', '#c98b5e', '#a96b46', '#7a4b30', '#5a3523'],
  hairStyle: ['short', 'bun', 'long', 'spiky', 'curls', 'none'],
  hairColor: ['#2e211b', '#6b3f24', '#c98b2e', '#e2503f', '#3f6fd8', '#9b59b6'],
  shirt: ['#e2503f', '#3f8fd8', '#43a06a', '#f0a93b', '#9b59b6', '#f2f2f2', '#2c3e50', '#e87aa8'],
  pants: ['#34495e', '#2c3e50', '#7a5230', '#4a4a4a', '#8a5a3b'],
  shoes: ['#3b2a20', '#ffffff', '#d94f3d', '#2f6fd0'],
  eyes: ['round', 'happy', 'wink', 'glasses'],
  accessory: ['none', 'hat', 'scarf', 'flower', 'headphones'],
  expression: ['smile', 'neutral', 'excited']
};

export const DEFAULT_AVATAR = {
  skin: AVATAR_PARTS.skin[0],
  hairStyle: 'short',
  hairColor: AVATAR_PARTS.hairColor[0],
  shirt: AVATAR_PARTS.shirt[1],
  pants: AVATAR_PARTS.pants[0],
  shoes: AVATAR_PARTS.shoes[0],
  eyes: 'round',
  accessory: 'none',
  expression: 'smile'
};

export function sanitizeAvatar(config) {
  const result = {};
  for (const key of Object.keys(AVATAR_PARTS)) {
    const value = config && typeof config === 'object' ? config[key] : undefined;
    result[key] = AVATAR_PARTS[key].includes(value) ? value : DEFAULT_AVATAR[key];
  }
  return result;
}
