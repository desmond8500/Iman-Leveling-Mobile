/**
 * Hub central du parcours : la Ville Lumière et ses bâtiments. Les coordonnées sont en pixels
 * des fonds `ville/<moment>.webp` (1672 × 941, les quatre moments se superposent au pixel près).
 * Un bâtiment ouvre soit un lieu du parcours, soit une page de l'app, soit une fenêtre du jeu.
 */
export const HUB_W = 1672;
export const HUB_H = 941;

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
  /** Présentation (bâtiments qui ne mènent pas à un lieu du parcours). */
  text?: string;
  /** Point où le personnage s'arrête devant l'entrée. */
  door: HubPoint;
  /** Zone qu'on peut toucher pour choisir le bâtiment. */
  hit: { x: number; y: number; w: number; h: number };
  /** Centre du panneau du bâtiment. */
  sign: HubPoint;
  /** Façade assombrie la nuit quand le bâtiment est fermé (fenêtres éteintes). */
  shade?: { x: number; y: number; w: number; h: number };
}

/** Centre de la place, au sud de la fontaine : tous les trajets y passent. */
export const HUB_PLAZA: HubPoint = { x: 838, y: 600 };

export const HUB_BUILDINGS: readonly HubBuilding[] = [
  {
    id: 'parc',
    label: 'Parc',
    place: 'maison',
    door: { x: 1235, y: 790 },
    hit: { x: 1090, y: 640, w: 520, h: 225 },
    sign: { x: 1330, y: 662 },
  },
  {
    id: 'universite',
    label: 'Université',
    place: 'ecole',
    door: { x: 420, y: 522 },
    hit: { x: 235, y: 95, w: 345, h: 410 },
    sign: { x: 408, y: 218 },
    shade: { x: 240, y: 100, w: 335, h: 395 },
  },
  {
    id: 'marche',
    label: 'Marché',
    place: 'travail',
    door: { x: 520, y: 790 },
    hit: { x: 10, y: 585, w: 470, h: 280 },
    sign: { x: 245, y: 655 },
    shade: { x: 20, y: 600, w: 440, h: 250 },
  },
  {
    id: 'mosquee',
    label: 'Mosquée',
    talk: 'imam',
    text: "L'imam t'attend devant la mosquée.",
    door: { x: 792, y: 380 },
    hit: { x: 630, y: 10, w: 415, h: 340 },
    sign: { x: 838, y: 182 },
  },
  {
    id: 'bibliotheque',
    label: 'Bibliothèque',
    panel: 'library',
    text: 'La Bibliothèque du Savoir : le Coran, les hadiths, les prophètes et plus encore.',
    door: { x: 1318, y: 520 },
    hit: { x: 1110, y: 230, w: 415, h: 290 },
    sign: { x: 1318, y: 280 },
    shade: { x: 1120, y: 240, w: 395, h: 240 },
  },
];

/** L'imam, debout au pied des marches de la mosquée (pieds). */
export const HUB_IMAM: HubPoint = { x: 892, y: 378 };

/** Fonds de la ville et décors flous des dialogues, pour chaque moment de la journée. */
export type HubBackground = 'aube' | 'jour' | 'crepuscule' | 'nuit';
const ART = import.meta.glob('../assets/ville/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
export const hubBackground = (key: HubBackground): string => ART[`../assets/ville/${key}.webp`] ?? ART['../assets/ville/jour.webp'];
export const hubSign = (buildingId: string): string => ART[`../assets/ville/panneau-${buildingId}.webp`] ?? '';
/** Autre image de la planche de la ville (boutons du menu…). */
export const hubArt = (name: string): string => ART[`../assets/ville/${name}.webp`] ?? '';
export const sceneOf = (buildingId: string, key: HubBackground = 'jour'): string =>
  ART[`../assets/ville/scene-${buildingId}-${key}.webp`] ?? ART[`../assets/ville/scene-mosquee-${key}.webp`] ?? ART['../assets/ville/scene-mosquee-jour.webp'];

/** Bâtiment qui ouvre un lieu du parcours. */
export const buildingOfPlace = (placeId: string) => HUB_BUILDINGS.find((b) => b.place === placeId);

/** Trajet : on repasse toujours par la place centrale (les rues partent de là). */
export function hubPath(from: HubPoint, to: HubPoint): HubPoint[] {
  const near = (a: HubPoint, b: HubPoint) => Math.hypot(a.x - b.x, a.y - b.y) < 10;
  if (near(from, to)) return [from];
  if (near(from, HUB_PLAZA) || near(to, HUB_PLAZA)) return [from, to];
  return [from, HUB_PLAZA, to];
}

/** Passants de la ville : où ils se tiennent (pieds) et qui ils sont, par lieu. */
export const HUB_CROWDS: Record<string, ReadonlyArray<{ at: HubPoint; sprite: string }>> = {
  mosquee: [
    { at: { x: 705, y: 395 }, sprite: 'bailo' },
    { at: { x: 970, y: 395 }, sprite: 'kufi' },
    { at: { x: 745, y: 418 }, sprite: 'fez' },
    { at: { x: 930, y: 418 }, sprite: 'turban' },
    { at: { x: 680, y: 435 }, sprite: 'passante-rose' },
    { at: { x: 1000, y: 435 }, sprite: 'jaune' },
    { at: { x: 770, y: 445 }, sprite: 'passant-costume' },
    { at: { x: 905, y: 445 }, sprite: 'bleue' },
  ],
  parc: [
    { at: { x: 1150, y: 772 }, sprite: 'fillette' },
    { at: { x: 1430, y: 802 }, sprite: 'garcon-bleu' },
    { at: { x: 1260, y: 808 }, sprite: 'passante-verte' },
    { at: { x: 1340, y: 792 }, sprite: 'fez' },
    { at: { x: 1540, y: 802 }, sprite: 'bleue' },
    { at: { x: 1215, y: 840 }, sprite: 'scout' },
    { at: { x: 1300, y: 845 }, sprite: 'violette' },
    { at: { x: 1120, y: 832 }, sprite: 'idrissa' },
  ],
  universite: [
    { at: { x: 470, y: 548 }, sprite: 'gardien' },
    { at: { x: 360, y: 545 }, sprite: 'prof-youssef' },
    { at: { x: 300, y: 560 }, sprite: 'prof-aicha' },
  ],
  bibliotheque: [
    { at: { x: 1385, y: 528 }, sprite: 'bibliothecaire' },
    { at: { x: 1255, y: 528 }, sprite: 'docteur' },
  ],
  marche: [
    { at: { x: 470, y: 852 }, sprite: 'commercant' },
    { at: { x: 590, y: 822 }, sprite: 'livreur' },
  ],
  rue: [
    { at: { x: 645, y: 605 }, sprite: 'passante-rose' },
    { at: { x: 1030, y: 605 }, sprite: 'garcon-bleu' },
    { at: { x: 1010, y: 790 }, sprite: 'passante-verte' },
  ],
};

/** Point vers lequel regardent les passants d'un lieu. */
export const HUB_FOCUS: Record<string, number> = { mosquee: 838, parc: 1330, universite: 410, bibliotheque: 1318, marche: 245, rue: 838 };
