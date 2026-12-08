/**
 * Le monde d'Iman Leveling : le terrain (`world/terrain.webp`, 1672 × 941), ses bâtiments et ses lieux.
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
  /** Centre de l'étiquette. */
  tag: { x: number; y: number };
  /** Zone qu'on peut toucher. */
  area: { x: number; y: number; w: number; h: number };
  /** Ce qu'ouvre le lieu ; absent : pas encore ouvert. */
  to?: string;
  panel?: 'library';
}

/**
 * Lieux du monde, posés sur le terrain (`world/terrain.webp`) : la Ville Lumière sur la grande
 * place, la maison familiale à sa droite, puis les régions autour.
 */
export const WORLD_PLACES: readonly WorldPlace[] = [
  { id: 'ville', name: 'Ville Lumière', sub: 'Hub central', pin: 'ville', tag: { x: 840, y: 470 }, area: { x: 680, y: 130, w: 320, h: 380 }, to: '/tabs/rpg' },
  {
    id: 'bibliotheque',
    name: 'Bibliothèque des Savoirs',
    sub: 'Coran, hadiths, prophètes',
    pin: 'livre',
    tag: { x: 560, y: 318 },
    area: { x: 520, y: 150, w: 160, h: 160 },
    panel: 'library',
  },
  { id: 'universite', name: "Université d'IMAN", sub: "L'école", pin: 'universite', tag: { x: 1130, y: 305 }, area: { x: 990, y: 120, w: 180, h: 175 }, to: '/tabs/rpg?b=universite' },
  { id: 'maison', name: 'Maison', sub: 'Famille et vie quotidienne', pin: 'maison', tag: { x: 1265, y: 500 }, area: { x: 1140, y: 300, w: 250, h: 190 }, to: '/tabs/rpg/maison/plan' },
  { id: 'marche', name: 'Marché Halal', sub: 'Le travail', pin: 'marche', tag: { x: 1545, y: 545 }, area: { x: 1400, y: 400, w: 272, h: 130 }, to: '/tabs/rpg?b=marche' },
  { id: 'montagne', name: 'Montagne du Savoir', sub: 'Défis et épreuves', pin: 'montagne', tag: { x: 240, y: 285 }, area: { x: 60, y: 120, w: 220, h: 150 } },
  { id: 'foret', name: 'Forêt de la Réflexion', sub: 'Quêtes et entraide', pin: 'foret', tag: { x: 175, y: 455 }, area: { x: 0, y: 300, w: 330, h: 170 } },
  { id: 'oasis', name: 'Oasis de la Générosité', sub: 'Solidarité', pin: 'oasis', tag: { x: 1530, y: 330 }, area: { x: 1320, y: 110, w: 352, h: 200 } },
  { id: 'sante', name: 'Centre de Santé', sub: 'Prévention et bien-être', pin: 'sante', tag: { x: 610, y: 720 }, area: { x: 510, y: 560, w: 200, h: 140 } },
  { id: 'atelier', name: 'Atelier Tech', sub: 'Création et solutions', pin: 'atelier', tag: { x: 1060, y: 740 }, area: { x: 950, y: 540, w: 220, h: 180 } },
  { id: 'ferme', name: "Ferme d'Al-Baraka", sub: 'Agriculture', pin: 'foret', tag: { x: 200, y: 760 }, area: { x: 60, y: 560, w: 330, h: 180 } },
  { id: 'port', name: 'Port du Partage', sub: 'Échanges et missions', pin: 'port', tag: { x: 1500, y: 880 }, area: { x: 1260, y: 700, w: 300, h: 180 } },
];

/** Où se tient le joueur sur la carte : sur la grande place de la Ville Lumière. */
export const WORLD_ME = { x: 840, y: 410 };

/** Élément de la planche posé sur le terrain : pied (x, y) et largeur affichée. */
export interface WorldSprite {
  sprite: string;
  x: number;
  y: number;
  w: number;
  /** Lieu dont c'est le bâtiment (il s'illumine quand on le touche). */
  place?: string;
  /** Balancement au vent (degrés). */
  sway?: number;
  /** Bateau qui tangue. */
  float?: boolean;
  flip?: boolean;
}

/** Bâtiments et décor de la planche (`world/elements/<sprite>.webp`), du fond vers l'avant. */
export const WORLD_SPRITES: readonly WorldSprite[] = [
  // Ville Lumière : la mosquée au nord de la grande place, avec lampadaires et bannières
  { sprite: 'cypres', x: 655, y: 380, w: 80, sway: 0.6 },
  { sprite: 'cypres', x: 1025, y: 380, w: 80, sway: 0.6, flip: true },
  { sprite: 'mosquee', x: 840, y: 400, w: 300, place: 'ville' },
  { sprite: 'lampadaire', x: 585, y: 470, w: 22 },
  { sprite: 'lampadaire', x: 1095, y: 470, w: 22 },
  { sprite: 'banniere', x: 700, y: 545, w: 40, sway: 2 },
  { sprite: 'banniere', x: 980, y: 545, w: 40, sway: 2 },
  { sprite: 'fleurs_roses', x: 760, y: 565, w: 60 },
  { sprite: 'fleurs_jaunes', x: 925, y: 565, w: 56 },
  // Bibliothèque et université
  { sprite: 'arbre_rose', x: 470, y: 300, w: 90, sway: 0.8 },
  { sprite: 'bibliotheque', x: 600, y: 300, w: 150, place: 'bibliotheque' },
  { sprite: 'ecole', x: 1080, y: 290, w: 160, place: 'universite' },
  { sprite: 'arbre_jaune', x: 1195, y: 285, w: 80, sway: 0.8 },
  // Maison familiale, à droite de la place
  { sprite: 'maison', x: 1265, y: 470, w: 240, place: 'maison' },
  // Marché Halal
  { sprite: 'etal', x: 1470, y: 505, w: 140, place: 'marche' },
  { sprite: 'auvent', x: 1605, y: 490, w: 120, place: 'marche' },
  { sprite: 'tonneau', x: 1545, y: 512, w: 28 },
  { sprite: 'caisse', x: 1580, y: 520, w: 30 },
  // Oasis
  { sprite: 'porte', x: 1500, y: 265, w: 90 },
  { sprite: 'palmier2', x: 1580, y: 280, w: 80, sway: 1.2 },
  // Montagne du Savoir et forêt
  { sprite: 'panneau', x: 300, y: 300, w: 38 },
  { sprite: 'banniere_violette', x: 120, y: 285, w: 34, sway: 2 },
  // Ferme d'Al-Baraka
  { sprite: 'moulin', x: 175, y: 690, w: 115, place: 'ferme' },
  { sprite: 'barriere', x: 290, y: 720, w: 120 },
  { sprite: 'barriere2', x: 95, y: 740, w: 100 },
  { sprite: 'fleurs_rouges', x: 330, y: 650, w: 60 },
  // Centre de santé et atelier
  { sprite: 'hopital', x: 610, y: 680, w: 175, place: 'sante' },
  { sprite: 'palais', x: 1060, y: 705, w: 200, place: 'atelier' },
  { sprite: 'arbre2', x: 935, y: 650, w: 70, sway: 0.8 },
  // Port du Partage
  { sprite: 'ponton', x: 1440, y: 805, w: 160, place: 'port' },
  { sprite: 'bateau', x: 1320, y: 850, w: 110, float: true, place: 'port' },
];

const ART = import.meta.glob('../assets/world/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
/** Image de la planche du monde (épingles `pin-…`, icônes `ico-…`, terrain `terrain`). */
export const worldArt = (name: string): string => ART[`../assets/world/${name}.webp`] ?? '';

const ELEMENTS = import.meta.glob('../assets/world/elements/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
/** Bâtiment ou élément de décor de la planche du monde. */
export const worldElement = (name: string): string => ELEMENTS[`../assets/world/elements/${name}.webp`] ?? '';
