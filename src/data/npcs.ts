/**
 * Personnages non joueurs dessinés (planche « PNJ ») : pose de face, de trois-quarts et portrait.
 * Chaque pose est détourée, alignée aux pieds sur un cadre commun de 110 × 210.
 */
export const NPC_SPRITES = [
  'imam',
  'costume',
  'professeure',
  'fez',
  'docteur',
  'scout',
  'vieil-homme',
  'violette',
  'garcon',
  'fillette',
  'kufi',
  'bleue',
  'livreur',
  'fermier',
  'turban',
  'jaune',
  'imam-ahmed',
  'passant-costume',
  'passante-rose',
  'garcon-bleu',
  'passante-verte',
  'vendeur',
] as const;
export type NpcSprite = (typeof NPC_SPRITES)[number];

export const isNpcSprite = (id: string): id is NpcSprite => (NPC_SPRITES as readonly string[]).includes(id);

/** Personnage de chaque rencontre du parcours. */
export const ENCOUNTER_NPCS: Record<string, NpcSprite> = {
  'maison-pere': 'fez',
  'maison-mere': 'jaune',
  'maison-frere': 'garcon',
  'maison-oncle': 'vieil-homme',
  'maison-soeur': 'bleue',
  'maison-grand-mere': 'violette',
  'ecole-triche': 'turban',
  'ecole-priere': 'kufi',
  'ecole-moquerie': 'scout',
  'ecole-savoir': 'professeure',
  'travail-patron': 'costume',
  'travail-cadeau': 'fermier',
  'travail-paie': 'docteur',
  'travail-pointage': 'livreur',
};

/** Personnage d'une rencontre ; l'imam par défaut. */
export const npcSprite = (encounterId: string): NpcSprite => ENCOUNTER_NPCS[encounterId] ?? 'imam';

/** L'imam de la mosquée, qui accueille le joueur dans la ville. */
export const IMAM = { id: 'imam-ahmed' as NpcSprite, name: 'Imam Ahmed' };
