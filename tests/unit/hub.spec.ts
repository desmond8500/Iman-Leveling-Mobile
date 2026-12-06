import { buildingOfPlace, HUB_BUILDINGS, HUB_H, HUB_PLAZA, HUB_W, hubPath } from '../../src/data/hub';
import { RPG_PLACES } from '../../src/data/rpg';
import { ENCOUNTER_NPCS, isNpcSprite } from '../../src/data/npcs';
import { LIBRARY_SHELVES, WORLD_REGIONS } from '../../src/data/library';

describe('hub central', () => {
  test('chaque lieu du parcours a son bâtiment', () => {
    for (const p of RPG_PLACES) expect(buildingOfPlace(p.id)).toBeDefined();
  });
  test('chaque bâtiment mène quelque part et reste dans l’image', () => {
    for (const b of HUB_BUILDINGS) {
      expect([b.place, b.to, b.panel, b.talk].filter(Boolean)).toHaveLength(1);
      for (const p of [b.door, b.sign]) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(HUB_W);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeLessThanOrEqual(HUB_H);
      }
    }
  });
  test('les trajets passent par la place centrale', () => {
    const a = HUB_BUILDINGS[0].door;
    const b = HUB_BUILDINGS[1].door;
    expect(hubPath(a, b)).toEqual([a, HUB_PLAZA, b]);
    expect(hubPath(HUB_PLAZA, b)).toEqual([HUB_PLAZA, b]);
    expect(hubPath(a, a)).toEqual([a]);
  });
});

describe('PNJ, bibliothèque et carte du monde', () => {
  test('chaque rencontre a un PNJ dessiné', () => {
    for (const p of RPG_PLACES) for (const e of p.encounters) expect(isNpcSprite(ENCOUNTER_NPCS[e.id] ?? '')).toBe(true);
  });
  test('chaque rayon mène quelque part, sauf celui des leçons du parcours', () => {
    for (const s of LIBRARY_SHELVES) expect(Boolean(s.to) || s.id === 'actions').toBe(true);
  });
  test('une seule région du monde est ouverte : la ville', () => {
    expect(WORLD_REGIONS.filter((r) => r.open).map((r) => r.id)).toEqual(['ville']);
  });
});
