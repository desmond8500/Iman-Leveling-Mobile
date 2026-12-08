/**
 * Grille de déplacement invisible (cases) et recherche de chemin A*, à la façon des RPG vus de
 * dessus : on se déplace d'une case à la fois dans les quatre directions, en contournant les murs
 * et les meubles.
 */
export interface Cell {
  x: number;
  y: number;
}

/** Rectangle de cases, bornes incluses : [x0, y0, x1, y1]. */
export type CellRect = [number, number, number, number];

export interface Grid {
  cols: number;
  rows: number;
  /** true : on peut marcher sur la case. */
  walk: boolean[];
}

export const cellKey = (c: Cell, cols: number) => c.y * cols + c.x;

/** Grille à partir des zones où l'on marche, moins les obstacles (meubles, murs…). */
export function buildGrid(cols: number, rows: number, walk: CellRect[], block: CellRect[]): Grid {
  const g: Grid = { cols, rows, walk: new Array(cols * rows).fill(false) };
  const paint = (rects: CellRect[], v: boolean) => {
    for (const [x0, y0, x1, y1] of rects)
      for (let y = Math.max(0, y0); y <= Math.min(rows - 1, y1); y++)
        for (let x = Math.max(0, x0); x <= Math.min(cols - 1, x1); x++) g.walk[y * cols + x] = v;
  };
  paint(walk, true);
  paint(block, false);
  return g;
}

export function isWalkable(g: Grid, c: Cell, occupied?: Set<number>): boolean {
  if (c.x < 0 || c.y < 0 || c.x >= g.cols || c.y >= g.rows) return false;
  const k = cellKey(c, g.cols);
  return g.walk[k] && !occupied?.has(k);
}

const DIRS: Cell[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

/**
 * Plus court chemin (A*, quatre directions) de `from` à `to`, sans la case de départ.
 * Vide si l'arrivée est inaccessible ou identique au départ.
 */
export function findPath(g: Grid, from: Cell, to: Cell, occupied?: Set<number>): Cell[] {
  if (from.x === to.x && from.y === to.y) return [];
  if (!isWalkable(g, to, occupied)) return [];
  const cols = g.cols;
  const start = cellKey(from, cols);
  const goal = cellKey(to, cols);
  const h = (k: number) => Math.abs((k % cols) - to.x) + Math.abs(Math.floor(k / cols) - to.y);
  const gScore = new Map<number, number>([[start, 0]]);
  const came = new Map<number, number>();
  // File de priorité simple (la grille est petite)
  const open: Array<{ k: number; f: number }> = [{ k: start, f: h(start) }];
  const closed = new Set<number>();
  while (open.length) {
    let best = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[best].f) best = i;
    const { k } = open.splice(best, 1)[0];
    if (k === goal) {
      const path: Cell[] = [];
      let cur = k;
      while (cur !== start) {
        path.unshift({ x: cur % cols, y: Math.floor(cur / cols) });
        cur = came.get(cur)!;
      }
      return path;
    }
    if (closed.has(k)) continue;
    closed.add(k);
    const cx = k % cols;
    const cy = Math.floor(k / cols);
    for (const d of DIRS) {
      const n = { x: cx + d.x, y: cy + d.y };
      if (!isWalkable(g, n, occupied)) continue;
      const nk = cellKey(n, cols);
      const tentative = (gScore.get(k) ?? 0) + 1;
      if (tentative < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, tentative);
        came.set(nk, k);
        open.push({ k: nk, f: tentative + h(nk) });
      }
    }
  }
  return [];
}

/** Case accessible la plus proche d'une case visée (recherche en anneaux). */
export function nearestWalkable(g: Grid, target: Cell, occupied?: Set<number>, maxRadius = 6): Cell | null {
  if (isWalkable(g, target, occupied)) return target;
  for (let r = 1; r <= maxRadius; r++) {
    let best: Cell | null = null;
    let bestD = Infinity;
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const c = { x: target.x + dx, y: target.y + dy };
        const d = Math.abs(dx) + Math.abs(dy);
        if (d < bestD && isWalkable(g, c, occupied)) {
          best = c;
          bestD = d;
        }
      }
    if (best) return best;
  }
  return null;
}

/** Direction d'un pas d'une case à sa voisine. */
export function stepFacing(from: Cell, to: Cell): 'up' | 'down' | 'left' | 'right' {
  if (to.x > from.x) return 'right';
  if (to.x < from.x) return 'left';
  return to.y > from.y ? 'down' : 'up';
}
