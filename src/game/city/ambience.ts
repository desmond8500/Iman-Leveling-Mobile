/**
 * Ambiance animée de la Ville Lumière (coordonnées du fond 1672 × 941) : fontaine, circulation,
 * oiseaux, pigeons, vie du parc, arbres, bannières, lampadaires et étoiles.
 * Données partagées par la scène Phaser de la ville et l'ancienne couche SVG.
 */
const ART = import.meta.glob('../../assets/anim/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
/** Adresse d'une image de la planche des assets animés. */
export const ambArt = (name: string): string => ART[`../../assets/anim/${name}.webp`] ?? '';

export type ParkLevel = 'empty' | 'few' | 'full';
/** Ce qui est visible au parc selon sa fréquentation. */
export const parkVisible = (park: ParkLevel | undefined, min: 'few' | 'full') => (park === 'full' ? true : park === 'few' ? min === 'few' : false);

export const FOUNTAIN: Array<[number, number]> = [
  [232, 150],
  [228, 152],
  [222, 162],
  [222, 166],
  [220, 184],
  [220, 184],
  [222, 184],
  [222, 184],
];
export const FK = 1.08;
export const FOUNTAIN_X = 838;
export const FOUNTAIN_Y = 524;
export const RIPPLES = [
  { x: 790, y: 492 },
  { x: 886, y: 496 },
  { x: 838, y: 508 },
];

/** Véhicules de la route du bas : voie du haut vers la droite, voie du bas vers la gauche. */
export const VEHICLES = [
  { id: 'taxi', kind: 'taxi', w: 150, h: 74, dir: 'right', lane: 906, speed: 13, delay: 0, night: true },
  { id: 'bus', kind: 'bus', w: 240, h: 108, dir: 'left', lane: 940, speed: 17, delay: -6, night: false },
  { id: 'voiture', kind: 'voiture', w: 150, h: 63, dir: 'left', lane: 940, speed: 12, delay: -11, night: true },
  { id: 'camion', kind: 'camion', w: 175, h: 104, dir: 'right', lane: 906, speed: 15, delay: -8, night: false },
] as const;
/** Oiseaux : colombes et oiseau bleu volent vers la droite (retournés pour aller à gauche), nuée au loin. */
export const BIRDS = [
  { id: 'colombe1', frames: 'colombe', w: 72, h: 36, y: 150, dir: 'right', dur: 16, delay: -3, cycle: 0.6 },
  { id: 'colombe2', frames: 'colombe', w: 60, h: 30, y: 205, dir: 'right', dur: 19, delay: -11, cycle: 0.66 },
  { id: 'oiseau', frames: 'oiseau', w: 54, h: 21, y: 280, dir: 'left', dur: 13, delay: -6, cycle: 0.42 },
  { id: 'nuee', frames: 'nuee', w: 90, h: 40, y: 60, dir: 'left', dur: 30, delay: -14, cycle: 0.9 },
] as const;
export const PIGEONS = [
  { id: 'p1', img: 'pigeon-0', x: 700, y: 572, w: 42, h: 37, delay: 0 },
  { id: 'p2', img: 'pigeon-1', x: 742, y: 586, w: 42, h: 37, delay: -1.3 },
  { id: 'p3', img: 'colombe-sol', x: 990, y: 575, w: 40, h: 42, delay: -0.7 },
];

/** Parc : jeux sur place (boucles), promeneurs, scènes ; d'abord pour « peu de monde », le reste quand il est plein. */
export const LOOPS = [
  { id: 'ballon', frames: 'enfant-ballon', x: 1262, y: 812, w: 72, h: 76, cycle: 0.9, min: 'few' },
  { id: 'corde', frames: 'enfant-corde', x: 1445, y: 805, w: 67, h: 86, cycle: 0.8, min: 'full' },
] as const;
export const WALKERS = [
  { id: 'pere', frames: 'pere', n: 6, y: 872, w: 54, h: 106, from: 990, to: 1700, dur: 24, delay: -4, cycle: 0.8, min: 'few' },
  { id: 'mere', frames: 'mere', n: 6, y: 872, w: 50, h: 106, from: 935, to: 1645, dur: 24, delay: -4, cycle: 0.8, min: 'few' },
  // La fille de la maison suit ses parents (marche en 4 images)
  { id: 'fille', frames: 'fille', n: 4, y: 874, w: 42, h: 88, from: 880, to: 1590, dur: 24, delay: -4, cycle: 0.7, min: 'few' },
  { id: 'court', frames: 'enfant-court', n: 6, y: 858, w: 64, h: 76, from: 1110, to: 1620, dur: 7, delay: -2, cycle: 0.45, min: 'full' },
  { id: 'marche', frames: 'enfant-marche', n: 6, y: 640, w: 60, h: 76, from: 560, to: 1120, dur: 20, delay: -9, cycle: 0.8, min: 'few' },
] as const;
export const SCENES = [
  { id: 'banc', img: 'scene-banc', x: 1228, y: 748, w: 134, h: 97, min: 'full' },
  { id: 'parler', img: 'scene-parler', x: 1555, y: 845, w: 105, h: 97, min: 'full' },
  { id: 'jouer', img: 'scene-jouer', x: 1330, y: 850, w: 118, h: 95, min: 'full' },
] as const;

/** Cimes d'arbres et palmiers qui se balancent (ellipse de la cime ; le pied est en bas). */
export const CROWNS = [
  { x: 60, y: 175, rx: 70, ry: 55 },
  { x: 120, y: 295, rx: 55, ry: 45 },
  { x: 1595, y: 160, rx: 65, ry: 50 },
  { x: 1585, y: 300, rx: 70, ry: 52 },
  { x: 620, y: 250, rx: 48, ry: 40 },
  { x: 1052, y: 245, rx: 48, ry: 40 },
  { x: 615, y: 360, rx: 42, ry: 34 },
  { x: 1060, y: 372, rx: 38, ry: 32 },
  { x: 512, y: 585, rx: 42, ry: 38 },
  { x: 512, y: 680, rx: 40, ry: 32 },
  { x: 1150, y: 585, rx: 42, ry: 36 },
  { x: 1348, y: 575, rx: 45, ry: 38 },
  { x: 1245, y: 650, rx: 42, ry: 32 },
  { x: 60, y: 760, rx: 65, ry: 55 },
  { x: 1600, y: 760, rx: 62, ry: 60 },
];
/** Bannières vertes au croissant, accrochées en haut à leur mât. */
export const FLAGS = [
  { x: 36, y: 474, w: 33, h: 88 },
  { x: 211, y: 400, w: 30, h: 66 },
  { x: 594, y: 470, w: 35, h: 96 },
  { x: 1049, y: 470, w: 35, h: 96 },
  { x: 1474, y: 694, w: 36, h: 98 },
  { x: 677, y: 730, w: 26, h: 50 },
  { x: 966, y: 730, w: 27, h: 52 },
];
/** Têtes des lampadaires (allumés au crépuscule et la nuit). */
export const LAMPS = [
  { x: 60, y: 462 },
  { x: 222, y: 378 },
  { x: 195, y: 270 },
  { x: 586, y: 435 },
  { x: 662, y: 352 },
  { x: 755, y: 330 },
  { x: 912, y: 330 },
  { x: 1020, y: 365 },
  { x: 1075, y: 305 },
  { x: 1088, y: 435 },
  { x: 1550, y: 378 },
  { x: 428, y: 578 },
  { x: 1228, y: 578 },
  { x: 510, y: 693 },
  { x: 700, y: 682 },
  { x: 963, y: 682 },
  { x: 1166, y: 660 },
  { x: 1468, y: 665 },
];
/** Étoiles du ciel de nuit (au-dessus des immeubles). */
export const STARS = Array.from({ length: 26 }, (_, i) => {
  const x = (i * 137 + 41) % 1640;
  const y = 8 + ((i * 53) % 58);
  return { x: x + 16, y, s: 0.6 + ((i * 7) % 5) * 0.18, d: (i * 0.41) % 3 };
});
