/**
 * Le monde d'Iman Leveling : la grande carte (`world/monde.webp`, 1672 × 941) et ses lieux.
 * Les coordonnées sont en pixels de l'image. Un lieu ouvert mène à la ville, à un bâtiment
 * de la ville ou à une fenêtre du jeu ; les autres arriveront dans de prochaines versions.
 */
export const WORLD_W = 1672;
export const WORLD_H = 941;

export interface WorldPlace {
  id: string;
  name: string;
  /** Sous-titre de l'étiquette (« Hub central »). */
  sub: string;
  /** Épingle de la planche (fichier `world/pin-<pin>.webp`). */
  pin: string;
  /** Bord gauche (ou droit, avec `right`) et milieu de l'étiquette. */
  tag: { x: number; y: number; right?: boolean };
  /** Zone qu'on peut toucher. */
  area: { x: number; y: number; w: number; h: number };
  /** Ce qu'ouvre le lieu ; absent : pas encore ouvert. */
  to?: string;
  panel?: 'library';
}

export const WORLD_PLACES: readonly WorldPlace[] = [
  {
    id: 'ville',
    name: 'Ville Lumière',
    sub: 'Hub central',
    pin: 'ville',
    tag: { x: 715, y: 490 },
    area: { x: 640, y: 180, w: 360, h: 380 },
    to: '/tabs/rpg',
  },
  {
    id: 'bibliotheque',
    name: 'Bibliothèque des Savoirs',
    sub: 'Coran, hadiths, prophètes',
    pin: 'livre',
    tag: { x: 440, y: 318 },
    area: { x: 460, y: 175, w: 200, h: 150 },
    panel: 'library',
  },
  {
    id: 'universite',
    name: "Université d'IMAN",
    sub: "L'école",
    pin: 'universite',
    tag: { x: 1040, y: 312 },
    area: { x: 980, y: 170, w: 240, h: 130 },
    to: '/tabs/rpg?b=universite',
  },
  {
    id: 'marche',
    name: 'Marché Halal',
    sub: 'Le travail',
    pin: 'marche',
    tag: { x: 1650, y: 440, right: true },
    area: { x: 1200, y: 320, w: 472, h: 240 },
    to: '/tabs/rpg?b=marche',
  },
  {
    id: 'maison',
    name: 'Maison familiale',
    sub: 'Ton foyer',
    pin: 'maison',
    tag: { x: 560, y: 742 },
    area: { x: 540, y: 640, w: 200, h: 120 },
    to: '/tabs/rpg/maison/plan',
  },
  { id: 'montagne', name: 'Montagne du Savoir', sub: 'Défis et épreuves', pin: 'montagne', tag: { x: 205, y: 232 }, area: { x: 70, y: 140, w: 200, h: 150 } },
  { id: 'foret', name: 'Forêt de la Réflexion', sub: 'Quêtes et entraide', pin: 'foret', tag: { x: 118, y: 400 }, area: { x: 20, y: 300, w: 300, h: 170 } },
  { id: 'oasis', name: 'Oasis de la Générosité', sub: 'Solidarité', pin: 'oasis', tag: { x: 1650, y: 265, right: true }, area: { x: 1300, y: 120, w: 372, h: 200 } },
  { id: 'sante', name: 'Centre de Santé', sub: 'Prévention et bien-être', pin: 'sante', tag: { x: 465, y: 655 }, area: { x: 400, y: 520, w: 200, h: 120 } },
  { id: 'atelier', name: 'Atelier Tech', sub: 'Création et solutions', pin: 'atelier', tag: { x: 948, y: 683 }, area: { x: 930, y: 530, w: 250, h: 130 } },
  { id: 'ferme', name: "Ferme d'Al-Baraka", sub: 'Agriculture', pin: 'foret', tag: { x: 145, y: 700 }, area: { x: 0, y: 520, w: 400, h: 260 } },
  { id: 'port', name: 'Port du Partage', sub: 'Échanges et missions', pin: 'port', tag: { x: 1650, y: 668, right: true }, area: { x: 1220, y: 560, w: 452, h: 260 } },
];

/** Où se tient le joueur sur la carte : au cœur de la Ville Lumière. */
export const WORLD_ME = { x: 835, y: 430 };

const ART = import.meta.glob('../assets/world/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
/** Image de la planche du monde (épingles `pin-…`, icônes `ico-…`, fond `monde`). */
export const worldArt = (name: string): string => ART[`../assets/world/${name}.webp`] ?? '';
