import { ambArt, BIRDS, CROWNS, FLAGS, FOUNTAIN, LOOPS, parkVisible, PIGEONS, RIPPLES, SCENES, VEHICLES, WALKERS } from '../../src/game/city/ambience';
import { HUB_H, HUB_W } from '../../src/data/hub';

describe('ambiance de la ville (scène Phaser)', () => {
  test('le parc se remplit selon la fréquentation', () => {
    expect(parkVisible('empty', 'few')).toBe(false);
    expect(parkVisible('few', 'few')).toBe(true);
    expect(parkVisible('few', 'full')).toBe(false);
    expect(parkVisible('full', 'full')).toBe(true);
    expect(parkVisible(undefined, 'few')).toBe(false);
  });

  test('toutes les images animées existent', () => {
    const names = [
      ...FOUNTAIN.map((_, i) => `fontaine-${i}`),
      ...RIPPLES.map((_, i) => `remous-${i}`),
      ...VEHICLES.flatMap((v) => [0, 1, 2, 3, 4, 5].map((i) => `${v.kind}-${i}`)),
      ...BIRDS.flatMap((b) => [0, 1, 2, 3, 4, 5].map((i) => `${b.frames}-${i}`)),
      ...LOOPS.flatMap((l) => [0, 1, 2, 3, 4, 5].map((i) => `${l.frames}-${i}`)),
      ...WALKERS.flatMap((w) => Array.from({ length: w.n }, (_, i) => `${w.frames}-${i}`)),
      ...PIGEONS.map((p) => p.img),
      ...SCENES.map((s) => s.img),
      'etoile-filante',
    ];
    for (const n of names) expect(ambArt(n), n).not.toBe('');
  });

  test('arbres et bannières sont découpés dans le fond', () => {
    for (const c of CROWNS) {
      expect(c.x - c.rx).toBeGreaterThanOrEqual(-10);
      expect(c.x + c.rx).toBeLessThanOrEqual(HUB_W + 10);
      expect(c.y + c.ry).toBeLessThanOrEqual(HUB_H);
    }
    for (const f of FLAGS) {
      expect(f.x + f.w).toBeLessThanOrEqual(HUB_W);
      expect(f.y + f.h).toBeLessThanOrEqual(HUB_H);
    }
  });
});
