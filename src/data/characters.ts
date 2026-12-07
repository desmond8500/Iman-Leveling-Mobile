/**
 * Personnages jouables dessinés (planche « Ahmed, Aïcha, Youssef, Fatima »).
 * Chaque pose est une image détourée, alignée aux pieds sur un cadre commun de 76 × 116.
 */
export type CharacterPose = 'idle' | 'side' | 'walk' | 'back' | 'happy' | 'portrait';

/** Cadre commun des poses en pied des personnages jouables (les portraits sont carrés). */
export const CHAR_W = 76;
export const CHAR_H = 116;
/** Cadre commun des poses en pied des PNJ. */
export const NPC_W = 110;
export const NPC_H = 210;

const FILES = import.meta.glob('../assets/characters/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const NPC_FILES = import.meta.glob('../assets/npcs/*.webp', { eager: true, import: 'default' }) as Record<string, string>;

/** Adresse de l'image d'une pose ; repli sur Ahmed si le personnage est inconnu. */
export function characterImage(id: string, pose: CharacterPose): string {
  return FILES[`../assets/characters/${id}-${pose}.webp`] ?? FILES[`../assets/characters/ahmed-${pose}.webp`];
}

/** Ce qu'un composant doit savoir pour dessiner un personnage, joueur ou PNJ. */
export interface SpriteSet {
  w: number;
  h: number;
  idle: string;
  /** Les deux images de la marche. */
  walk: [string, string];
  /** Tourné de profil (vers `turnedFaces`). */
  turned: string;
  /** Sens vers lequel regardent les poses de profil : -1 gauche, 1 droite. */
  turnedFaces: -1 | 1;
  back: string;
  happy: string;
  portrait: string;
}

/** Images d'un personnage jouable ou d'un PNJ, selon son identifiant. */
export function spriteSet(id: string): SpriteSet {
  const npc = (pose: string) => NPC_FILES[`../assets/npcs/${id}-${pose}.webp`];
  if (npc('front')) {
    return {
      w: NPC_W,
      h: NPC_H,
      idle: npc('front'),
      walk: [npc('three') ?? npc('front'), npc('front')],
      turned: npc('three') ?? npc('front'),
      turnedFaces: 1,
      back: npc('front'),
      happy: npc('front'),
      portrait: npc('portrait'),
    };
  }
  const img = (pose: CharacterPose) => characterImage(id, pose);
  return {
    w: CHAR_W,
    h: CHAR_H,
    idle: img('idle'),
    walk: [img('side'), img('walk')],
    turned: img('side'),
    turnedFaces: -1,
    back: img('back'),
    happy: img('happy'),
    portrait: img('portrait'),
  };
}

export interface CharacterBio {
  /** Petite présentation affichée sur l'écran de choix. */
  text: string;
  /** Trois qualités mises en avant (purement descriptives, sans effet sur le jeu). */
  traits: Array<{ label: string; icon: 'book' | 'heart' | 'star' | 'moon' | 'gift' | 'school' | 'time' | 'chat' | 'leaf' }>;
}

export const CHARACTER_BIOS: Record<string, CharacterBio> = {
  ahmed: {
    text: 'Un jeune musulman curieux qui aime apprendre et aider les autres.',
    traits: [
      { label: 'Apprentissage', icon: 'book' },
      { label: 'Altruisme', icon: 'heart' },
      { label: 'Détermination', icon: 'star' },
    ],
  },
  aicha: {
    text: 'Douce et patiente, elle aime réciter les invocations du matin et du soir.',
    traits: [
      { label: 'Patience', icon: 'time' },
      { label: 'Invocation', icon: 'moon' },
      { label: 'Bienveillance', icon: 'heart' },
    ],
  },
  youssef: {
    text: 'Studieux et posé, il ne se sépare jamais de son Coran et adore les hadiths.',
    traits: [
      { label: 'Savoir', icon: 'school' },
      { label: 'Récitation', icon: 'book' },
      { label: 'Sagesse', icon: 'star' },
    ],
  },
  fatima: {
    text: 'Généreuse et souriante, elle veille à ne manquer aucune prière.',
    traits: [
      { label: 'Générosité', icon: 'gift' },
      { label: 'Constance', icon: 'leaf' },
      { label: 'Gratitude', icon: 'chat' },
    ],
  },
};
