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
