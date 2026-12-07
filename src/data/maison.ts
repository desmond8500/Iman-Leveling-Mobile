/*
 * La maison familiale : façade à quatre moments de la journée et pièces intérieures
 * (planches « Maison familiale & parc »).
 */
import type { HubBackground } from '@/data/hub';
import type { Point } from '@/utils/vectorScene';

const ART = import.meta.glob('../assets/maison/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const file = (name: string): string | undefined => ART[`../assets/maison/${name}.webp`];

/** Façade de la maison avec son jardin, au moment de la journée. */
export const houseBackground = (key: HubBackground = 'jour'): string => file(key) ?? file('jour') ?? '';

/** Grande façade de l'écran « Maison » (1672 × 941). */
export const houseFacade = (): string => file('facade') ?? file('jour') ?? '';

/** Pièce où se tient chaque personne de la maison quand elle te parle. */
export const ROOM_OF: Record<string, string> = {
  'maison-pere': 'salon',
  'maison-mere': 'cuisine',
  'maison-frere': 'chambre-garcons',
  'maison-oncle': 'salle-a-manger',
  'maison-soeur': 'chambre-filles',
  'maison-grand-mere': 'chambre-parents',
};
export const ROOM_LABELS: Record<string, string> = {
  salon: 'Salon',
  cuisine: 'Cuisine',
  'chambre-garcons': 'Chambre des garçons',
  'salle-a-manger': 'Salle à manger',
  'chambre-filles': 'Chambre des filles',
  'chambre-parents': 'Chambre des parents',
  bureau: 'Bureau',
};
/** Image de la pièce d'une rencontre de la maison, sinon rien. */
export const roomOf = (encounterId: string): string | undefined => {
  const room = ROOM_OF[encounterId];
  return room ? file(`piece-${room}`) : undefined;
};

/** Places des membres de la famille sur la pelouse, devant la façade (repère des scènes de lieu). */
export const HOUSE_SPOTS: Point[] = [
  { x: 52, y: 250 },
  { x: 118, y: 236 },
  { x: 244, y: 236 },
  { x: 310, y: 250 },
  { x: 84, y: 290 },
  { x: 278, y: 290 },
];

/** Plan du rez-de-chaussée vu de dessus (`plan-rdc.webp`, 1536 × 1024). */
export const PLAN_W = 1536;
export const PLAN_H = 1024;
export const planArt = (): string => file('plan-rdc') ?? '';

export interface HouseRoom {
  id: string;
  label: string;
  /** Zone qu'on touche, en pixels du plan. */
  area: { x: number; y: number; w: number; h: number };
  /** Où se tient la personne qui attend dans la pièce. */
  seat: Point;
  /** Ce qu'on lit quand personne n'attend dans la pièce. */
  text: string;
}

export const HOUSE_ROOMS: readonly HouseRoom[] = [
  { id: 'salon', label: 'Salon / Séjour', area: { x: 452, y: 352, w: 486, h: 348 }, seat: { x: 560, y: 430 }, text: 'Le salon, où la famille se retrouve pour lire le Coran ensemble.' },
  { id: 'salle-a-manger', label: 'Salle à manger', area: { x: 140, y: 492, w: 300, h: 160 }, seat: { x: 380, y: 545 }, text: 'On commence le repas par « Bismillâh » et on mange de la main droite.' },
  { id: 'cuisine', label: 'Cuisine', area: { x: 140, y: 345, w: 300, h: 146 }, seat: { x: 200, y: 405 }, text: 'La cuisine de la maison.' },
  { id: 'chambre-parents', label: 'Chambre des parents', area: { x: 860, y: 120, w: 340, h: 220 }, seat: { x: 1010, y: 220 }, text: 'On demande la permission avant d’entrer dans la chambre de ses parents.' },
  { id: 'chambre-garcons', label: 'Chambre des garçons', area: { x: 150, y: 120, w: 280, h: 212 }, seat: { x: 290, y: 215 }, text: 'Ta chambre. Avant de dormir, on récite Âyat al-Kursî.' },
  { id: 'chambre-filles', label: 'Chambre des filles', area: { x: 945, y: 350, w: 265, h: 182 }, seat: { x: 1085, y: 420 }, text: 'La chambre des filles.' },
  { id: 'bureau', label: 'Bureau / Étude', area: { x: 945, y: 540, w: 265, h: 190 }, seat: { x: 1100, y: 600 }, text: 'Ton coin d’étude. Le bouton « Étude », devant la maison, ouvre la bibliothèque (Coran, hadiths).' },
  { id: 'salle-de-bain', label: 'Salle de bain', area: { x: 432, y: 110, w: 186, h: 212 }, seat: { x: 525, y: 200 }, text: 'C’est ici qu’on fait ses ablutions avant la prière. « La purification est la moitié de la foi » (Muslim).' },
  { id: 'wc', label: 'WC', area: { x: 312, y: 662, w: 128, h: 160 }, seat: { x: 376, y: 720 }, text: 'On entre du pied gauche en demandant la protection d’Allah, et on sort du pied droit en disant « Ghufrânak » (Abû Dâwûd, Tirmidhî).' },
  { id: 'buanderie', label: 'Buanderie', area: { x: 140, y: 662, w: 170, h: 160 }, seat: { x: 225, y: 720 }, text: 'Des vêtements propres pour se tenir devant Allah dans la prière.' },
  { id: 'escalier', label: 'Escalier (vers l’étage)', area: { x: 622, y: 110, w: 230, h: 212 }, seat: { x: 735, y: 200 }, text: 'L’étage ouvrira dans une prochaine version, in cha Allah.' },
  { id: 'entree', label: 'Entrée', area: { x: 600, y: 720, w: 200, h: 170 }, seat: { x: 700, y: 800 }, text: 'En sortant, on dit : « Bismillâh, tawakkaltu ‘ala-Llâh, lâ hawla wa lâ quwwata illâ bi-Llâh » (Abû Dâwûd, Tirmidhî).' },
];
/** Ordre des lignes de la légende « Plan – RDC » dessinée sur le plan. */
export const PLAN_LEGEND = ['salon', 'salle-a-manger', 'cuisine', 'chambre-parents', 'chambre-garcons', 'chambre-filles', 'bureau', 'salle-de-bain', 'wc', 'buanderie', 'escalier'];
