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
  /** Sinon, fenêtre du jeu ouverte par ce bâtiment. */
  panel?: 'library';
  /** Sinon, PNJ à qui parler devant ce bâtiment. */
  talk?: 'imam';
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
    talk: 'imam',
    text: "L'imam t'attend devant la mosquée.",
    door: { x: 612, y: 292 },
    hit: { x: 470, y: 30, w: 290, h: 235 },
    sign: { x: 684, y: 126 },
  },
  {
    id: 'bibliotheque',
    label: 'Bibliothèque',
    panel: 'library',
    text: 'La Bibliothèque du Savoir : le Coran, les hadiths, les prophètes et plus encore.',
    door: { x: 965, y: 372 },
    hit: { x: 820, y: 168, w: 300, h: 205 },
    sign: { x: 1045, y: 214 },
  },
];

/** L'imam, debout devant la porte de la mosquée (pieds). */
export const HUB_IMAM: HubPoint = { x: 659, y: 285 };

/** Fond flouté des scènes de dialogue, selon le bâtiment devant lequel on parle. */
const SCENES = import.meta.glob('../assets/scene-*.webp', { eager: true, import: 'default' }) as Record<string, string>;
export const sceneOf = (buildingId: string): string =>
  SCENES[`../assets/scene-${buildingId}.webp`] ?? SCENES['../assets/scene-mosquee.webp'];

/** Bâtiment qui ouvre un lieu du parcours. */
export const buildingOfPlace = (placeId: string) => HUB_BUILDINGS.find((b) => b.place === placeId);

/** Trajet : on repasse toujours par la place centrale (les rues partent de là). */
export function hubPath(from: HubPoint, to: HubPoint): HubPoint[] {
  const near = (a: HubPoint, b: HubPoint) => Math.hypot(a.x - b.x, a.y - b.y) < 8;
  if (near(from, to)) return [from];
  if (near(from, HUB_PLAZA) || near(to, HUB_PLAZA)) return [from, to];
  return [from, HUB_PLAZA, to];
}

/** Têtes des lampadaires, qui s'allument le soir. */
export const HUB_LAMPS: readonly HubPoint[] = [
  { x: 45, y: 338 },
  { x: 433, y: 325 },
  { x: 799, y: 325 },
  { x: 377, y: 518 },
  { x: 510, y: 516 },
  { x: 717, y: 516 },
  { x: 853, y: 495 },
  { x: 1078, y: 482 },
  { x: 1107, y: 482 },
  { x: 530, y: 492 },
  { x: 694, y: 492 },
];

/** Fenêtres et portes qui s'éclairent le soir quand le bâtiment est ouvert. */
export const HUB_WINDOWS: Record<string, ReadonlyArray<{ x: number; y: number; w: number; h: number }>> = {
  mosquee: [
    { x: 594, y: 172, w: 42, h: 68 },
    { x: 500, y: 180, w: 22, h: 45 },
    { x: 705, y: 180, w: 22, h: 45 },
  ],
  bibliotheque: [
    { x: 938, y: 285, w: 58, h: 62 },
    { x: 885, y: 280, w: 35, h: 55 },
    { x: 1015, y: 280, w: 35, h: 55 },
  ],
  universite: [{ x: 205, y: 270, w: 210, h: 90 }],
  marche: [{ x: 100, y: 540, w: 220, h: 60 }],
};

/** Passants de la ville : où ils se tiennent (pieds) et qui ils sont, par lieu. */
export const HUB_CROWDS: Record<string, ReadonlyArray<{ at: HubPoint; sprite: string }>> = {
  mosquee: [
    { at: { x: 548, y: 298 }, sprite: 'vieil-homme' },
    { at: { x: 688, y: 298 }, sprite: 'kufi' },
    { at: { x: 588, y: 302 }, sprite: 'fez' },
    { at: { x: 728, y: 316 }, sprite: 'turban' },
    { at: { x: 520, y: 316 }, sprite: 'violette' },
    { at: { x: 642, y: 304 }, sprite: 'jaune' },
    { at: { x: 490, y: 300 }, sprite: 'costume' },
    { at: { x: 760, y: 302 }, sprite: 'bleue' },
  ],
  parc: [
    { at: { x: 880, y: 560 }, sprite: 'fillette' },
    { at: { x: 1050, y: 565 }, sprite: 'garcon' },
    { at: { x: 940, y: 595 }, sprite: 'jaune' },
    { at: { x: 995, y: 605 }, sprite: 'fez' },
    { at: { x: 1100, y: 610 }, sprite: 'bleue' },
    { at: { x: 965, y: 548 }, sprite: 'scout' },
    { at: { x: 895, y: 615 }, sprite: 'violette' },
    { at: { x: 1060, y: 625 }, sprite: 'fermier' },
  ],
  universite: [
    { at: { x: 381, y: 385 }, sprite: 'professeure' },
    { at: { x: 300, y: 385 }, sprite: 'costume' },
  ],
  bibliotheque: [
    { at: { x: 925, y: 392 }, sprite: 'docteur' },
    { at: { x: 1010, y: 388 }, sprite: 'violette' },
  ],
  marche: [
    { at: { x: 200, y: 628 }, sprite: 'fermier' },
    { at: { x: 300, y: 605 }, sprite: 'livreur' },
  ],
  rue: [
    { at: { x: 751, y: 355 }, sprite: 'jaune' },
    { at: { x: 461, y: 560 }, sprite: 'livreur' },
    { at: { x: 770, y: 588 }, sprite: 'scout' },
  ],
};

/** Point vers lequel regardent les passants d'un lieu. */
export const HUB_FOCUS: Record<string, number> = { mosquee: 615, parc: 990, universite: 330, bibliotheque: 965, marche: 220, rue: 607 };
