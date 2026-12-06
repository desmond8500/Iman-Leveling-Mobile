/**
 * Hub central du parcours : la ville et ses bâtiments (coordonnées en pixels de l'image
 * `hub-city.webp`, 1229 × 693). Un bâtiment ouvre soit un lieu du parcours, soit une page de l'app.
 */
export const HUB_W = 1229;
export const HUB_H = 693;

export interface HubPoint {
  x: number;
  y: number;
}

export interface HubBuilding {
  id: string;
  /** Nom écrit sur le panneau du bâtiment. */
  label: string;
  /** Lieu du parcours ouvert par ce bâtiment. */
  place?: string;
  /** Sinon, page de l'application ouverte par ce bâtiment. */
  to?: string;
  /** Présentation (bâtiments qui mènent à une page de l'app). */
  text?: string;
  /** Point où le personnage s'arrête devant l'entrée. */
  door: HubPoint;
  /** Zone qu'on peut toucher pour choisir le bâtiment. */
  hit: { x: number; y: number; w: number; h: number };
  /** Centre du panneau, pour y accrocher le badge d'état. */
  sign: HubPoint;
}

/** Centre de la place, par où passent tous les trajets. */
export const HUB_PLAZA: HubPoint = { x: 607, y: 446 };

export const HUB_BUILDINGS: readonly HubBuilding[] = [
  {
    id: 'parc',
    label: 'Parc',
    place: 'maison',
    door: { x: 905, y: 548 },
    hit: { x: 815, y: 452, w: 330, h: 185 },
    sign: { x: 1068, y: 462 },
  },
  {
    id: 'universite',
    label: 'Université',
    place: 'ecole',
    door: { x: 335, y: 352 },
    hit: { x: 175, y: 95, w: 250, h: 275 },
    sign: { x: 350, y: 226 },
  },
  {
    id: 'marche',
    label: 'Marché',
    place: 'travail',
    door: { x: 345, y: 548 },
    hit: { x: 15, y: 430, w: 330, h: 205 },
    sign: { x: 258, y: 478 },
  },
  {
    id: 'mosquee',
    label: 'Mosquée',
    to: '/tabs/prayer',
    text: 'Accomplis et note tes cinq prières du jour pour gagner des hasanat.',
    door: { x: 615, y: 270 },
    hit: { x: 470, y: 30, w: 290, h: 235 },
    sign: { x: 684, y: 126 },
  },
  {
    id: 'bibliotheque',
    label: 'Bibliothèque',
    to: '/tabs/quran',
    text: 'Lis le Coran et garde la trace de ta lecture.',
    door: { x: 965, y: 372 },
    hit: { x: 820, y: 168, w: 300, h: 205 },
    sign: { x: 1045, y: 214 },
  },
];

/** Bâtiment qui ouvre un lieu du parcours. */
export const buildingOfPlace = (placeId: string) => HUB_BUILDINGS.find((b) => b.place === placeId);

/** Trajet : on repasse toujours par la place centrale (les rues partent de là). */
export function hubPath(from: HubPoint, to: HubPoint): HubPoint[] {
  const near = (a: HubPoint, b: HubPoint) => Math.hypot(a.x - b.x, a.y - b.y) < 8;
  if (near(from, to)) return [from];
  if (near(from, HUB_PLAZA) || near(to, HUB_PLAZA)) return [from, to];
  return [from, HUB_PLAZA, to];
}
