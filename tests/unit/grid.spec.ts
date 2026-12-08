import { buildGrid, findPath, isWalkable, nearestWalkable, stepFacing } from '../../src/game/core/grid';
import floors from '../../src/data/houseFloors.json';

describe('grille de déplacement', () => {
  const g = buildGrid(6, 5, [[0, 0, 5, 4]], [[2, 0, 2, 3]]);

  test('les obstacles bloquent les cases', () => {
    expect(isWalkable(g, { x: 1, y: 1 })).toBe(true);
    expect(isWalkable(g, { x: 2, y: 1 })).toBe(false);
    expect(isWalkable(g, { x: -1, y: 0 })).toBe(false);
  });

  test('le chemin contourne le mur, case par case', () => {
    const p = findPath(g, { x: 0, y: 0 }, { x: 4, y: 0 });
    expect(p.at(-1)).toEqual({ x: 4, y: 0 });
    expect(p.some((c) => c.x === 2 && c.y === 4)).toBe(true);
    let prev = { x: 0, y: 0 };
    for (const c of p) {
      expect(Math.abs(c.x - prev.x) + Math.abs(c.y - prev.y)).toBe(1);
      expect(isWalkable(g, c)).toBe(true);
      prev = c;
    }
  });

  test('case inaccessible : pas de chemin, mais une case proche', () => {
    expect(findPath(g, { x: 0, y: 0 }, { x: 2, y: 1 })).toEqual([]);
    const n = nearestWalkable(g, { x: 2, y: 1 });
    expect(n && isWalkable(g, n)).toBe(true);
    expect(stepFacing({ x: 1, y: 1 }, { x: 1, y: 0 })).toBe('up');
  });
});

describe('maison (R+1)', () => {
  type Floor = { walk: number[][]; block: number[][]; spawns: Record<string, Array<number | string>>; warps: Array<{ cells: number[] }>; npcs: Array<{ at: number[] }> };
  const data = floors as unknown as { cols: number; rows: number; floors: Record<string, Floor> };
  for (const [id, f] of Object.entries(data.floors)) {
    test(`${id} : chaque personne, escalier et sortie est accessible`, () => {
      const grid = buildGrid(data.cols, data.rows, f.walk as [number, number, number, number][], f.block as [number, number, number, number][]);
      const occ = new Set(f.npcs.map((n) => n.at[1] * data.cols + n.at[0]));
      const start = Object.values(f.spawns)[0];
      const from = { x: Number(start[0]), y: Number(start[1]) };
      expect(isWalkable(grid, from, occ)).toBe(true);
      for (const n of f.npcs) {
        const [x, y] = n.at;
        const reach = [
          { x: x + 1, y },
          { x: x - 1, y },
          { x, y: y + 1 },
          { x, y: y - 1 },
        ].some((c) => (c.x === from.x && c.y === from.y) || findPath(grid, from, c, occ).length > 0);
        expect(reach).toBe(true);
      }
      for (const w of f.warps) {
        const [x0, y0] = w.cells;
        expect(findPath(grid, from, { x: x0 + 1, y: y0 }, occ).length).toBeGreaterThan(0);
      }
    });
  }
});
