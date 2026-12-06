/**
 * Personnages jouables dessinés (planche « Ahmed, Aïcha, Youssef, Fatima »).
 * Chaque pose est une image détourée, alignée aux pieds sur un cadre commun de 76 × 116.
 */
export type CharacterPose = 'idle' | 'side' | 'walk' | 'back' | 'happy' | 'portrait';

/** Cadre commun des poses en pied (les portraits sont carrés). */
export const CHAR_W = 76;
export const CHAR_H = 116;

const FILES = import.meta.glob('../assets/characters/*.webp', { eager: true, import: 'default' }) as Record<string, string>;

/** Adresse de l'image d'une pose ; repli sur Ahmed si le personnage est inconnu. */
export function characterImage(id: string, pose: CharacterPose): string {
  return FILES[`../assets/characters/${id}-${pose}.webp`] ?? FILES[`../assets/characters/ahmed-${pose}.webp`];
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
