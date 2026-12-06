import { AVATARS, avatarEmoji, DEFAULT_AVATAR, isKnownAvatar, PLAYER_NAME_MAX, sanitizeAvatar, sanitizePlayerName } from '../../src/utils/avatar';

describe('avatar', () => {
  test('les identifiants sont uniques et le défaut existe', () => {
    expect(new Set(AVATARS.map((a) => a.id)).size).toBe(AVATARS.length);
    expect(AVATARS.some((a) => a.id === DEFAULT_AVATAR)).toBe(true);
  });
  test('sanitizeAvatar garde une valeur connue et ignore le reste', () => {
    expect(sanitizeAvatar('aicha')).toBe('aicha');
    expect(sanitizeAvatar('soeur')).toBe('aicha');
    expect(sanitizeAvatar('sage')).toBe('youssef');
    expect(sanitizeAvatar('inconnu')).toBe(DEFAULT_AVATAR);
    expect(sanitizeAvatar(42)).toBe(DEFAULT_AVATAR);
    expect(sanitizeAvatar(null)).toBe(DEFAULT_AVATAR);
  });
  test('avatarEmoji retombe sur le défaut', () => {
    expect(avatarEmoji('fatima')).toBe('🧕');
    expect(avatarEmoji('zzz')).toBe(AVATARS[0].emoji);
  });
});

describe('nom du joueur et choix du personnage', () => {
  test('sanitizePlayerName nettoie et coupe à 10 caractères', () => {
    expect(sanitizePlayerName('  Abdou   Karim  ')).toBe('Abdou Kari');
    expect(sanitizePlayerName('Aïcha')).toBe('Aïcha');
    expect(sanitizePlayerName('   ')).toBe('');
    expect(sanitizePlayerName(12)).toBe('');
    expect(sanitizePlayerName(null)).toBe('');
    expect(Array.from(sanitizePlayerName('abcdefghijklmnop')).length).toBe(PLAYER_NAME_MAX);
  });
  test('isKnownAvatar ne reconnaît que les personnages existants', () => {
    expect(isKnownAvatar('youssef')).toBe(true);
    expect(isKnownAvatar('sage')).toBe(true);
    expect(isKnownAvatar(null)).toBe(false);
    expect(isKnownAvatar('zzz')).toBe(false);
  });
});
