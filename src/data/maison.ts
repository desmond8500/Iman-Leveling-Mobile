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
