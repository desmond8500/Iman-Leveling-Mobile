import { buildingOfPlace, HUB_BUILDINGS, HUB_H, HUB_PLAZA, HUB_W, hubPath } from '../../src/data/hub';
import { RPG_PLACES } from '../../src/data/rpg';

describe('hub central', () => {
  test('chaque lieu du parcours a son bâtiment', () => {
    for (const p of RPG_PLACES) expect(buildingOfPlace(p.id)).toBeDefined();
  });
  test('chaque bâtiment mène quelque part et reste dans l’image', () => {
    for (const b of HUB_BUILDINGS) {
      expect(Boolean(b.place) !== Boolean(b.to)).toBe(true);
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
