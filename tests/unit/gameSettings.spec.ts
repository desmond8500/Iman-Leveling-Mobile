import { animationsOff, defaultGameSettings, normalizeGameSettings, TEXT_SPEEDS, WALK_FACTORS } from '../../src/utils/gameSettings';
import { CHARACTER_BIOS } from '../../src/data/characters';
import { AVATARS } from '../../src/utils/avatar';

describe('réglages du jeu', () => {
  test('les valeurs absentes ou altérées reviennent aux défauts', () => {
    expect(normalizeGameSettings(null)).toEqual(defaultGameSettings());
    expect(normalizeGameSettings({ sfx: 'fort', vibration: 1, animations: 'parfois', textSpeed: 7 })).toEqual(defaultGameSettings());
  });
  test('le volume est borné entre 0 et 100', () => {
    expect(normalizeGameSettings({ sfx: 140 }).sfx).toBe(100);
    expect(normalizeGameSettings({ sfx: -5 }).sfx).toBe(0);
    expect(normalizeGameSettings({ sfx: 42.6 }).sfx).toBe(43);
  });
  test('les réglages valides sont gardés', () => {
    const s = { sfx: 0, vibration: false, animations: 'off', fullscreen: true, display: 'fullscreen', tips: false, textSpeed: 3, walkSpeed: 1, realtimeWorld: false };
    expect(normalizeGameSettings(s)).toEqual(s);
  });
  test('les anciennes sauvegardes « plein écran » passent au mode d’affichage', () => {
    expect(normalizeGameSettings({ fullscreen: true }).display).toBe('fullscreen');
    expect(normalizeGameSettings({}).display).toBe('auto');
    expect(normalizeGameSettings({ display: 'window' }).fullscreen).toBe(false);
  });
  test('animations : « auto » suit l’appareil, « off » coupe toujours', () => {
    expect(animationsOff('auto', true)).toBe(true);
    expect(animationsOff('auto', false)).toBe(false);
    expect(animationsOff('on', true)).toBe(false);
    expect(animationsOff('off', false)).toBe(true);
  });
  test('les vitesses vont de la plus lente à la plus rapide', () => {
    expect(TEXT_SPEEDS[1]).toBeLessThan(TEXT_SPEEDS[2]);
    expect(TEXT_SPEEDS[2]).toBeLessThan(TEXT_SPEEDS[3]);
    expect(WALK_FACTORS[1]).toBeLessThan(WALK_FACTORS[3]);
  });
});

describe('fiches des personnages', () => {
  test('chaque personnage a une présentation et trois qualités', () => {
    for (const a of AVATARS) {
      expect(CHARACTER_BIOS[a.id]?.text).toBeTruthy();
      expect(CHARACTER_BIOS[a.id].traits).toHaveLength(3);
    }
  });
});
