/** Étoile des mosaïques : sommets d'une étoile régulière, premier sommet en haut. */
export function starPoints(cx: number, cy: number, r: number, tips = 8, inner = innerOf(tips), turn = 0): string {
  return Array.from({ length: tips * 2 }, (_, i) => {
    const a = (i * Math.PI) / tips + turn;
    const d = i % 2 ? r * inner : r;
    return `${(cx + d * Math.sin(a)).toFixed(1)},${(cy - d * Math.cos(a)).toFixed(1)}`;
  }).join(' ');
}

/** Creux d'une étoile faite de deux polygones croisés (deux carrés pour huit branches). */
const innerOf = (tips: number) => Math.cos((2 * Math.PI) / tips) / Math.cos(Math.PI / tips);

/** Nombre de branches des pièces : chaque monde a son motif (jamais 6 : ce serait une étoile de David). */
const TIPS = [8, 10, 12, 9, 16];
export const tipsOf = (world: number) => TIPS[world - 1] ?? 8;
