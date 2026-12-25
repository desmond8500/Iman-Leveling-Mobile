import type { Motif } from './WorldMotif.vue';

/** Couleurs et objets de chaque monde d'arabe (numéro du monde − 1). */
export interface WorldTheme {
  sky: [string, string];
  /** Sol du chemin : haut puis bas. */
  ground: [string, string];
  road: string;
  motifs: [Motif, Motif];
}

export const WORLD_THEMES: readonly WorldTheme[] = [
  { sky: ['#132a55', '#3f6f8f'], ground: ['#1d5a46', '#103a34'], road: '#d8bd84', motifs: ['palm', 'bush'] },
  { sky: ['#3a2a3f', '#5b3f45'], ground: ['#5a3c33', '#38252a'], road: '#e3cf9e', motifs: ['ink', 'scroll'] },
  { sky: ['#2a1f4f', '#a2566a'], ground: ['#6a3b45', '#40243a'], road: '#e8b878', motifs: ['lantern', 'jar'] },
  { sky: ['#3b2a5e', '#e08a5c'], ground: ['#a0683f', '#6b4233'], road: '#f0d59a', motifs: ['tent', 'rock'] },
  { sky: ['#151c48', '#5a5aa0'], ground: ['#3b3a70', '#23234d'], road: '#d5cdec', motifs: ['column', 'books'] },
];

export const themeOf = (n: number): WorldTheme => WORLD_THEMES[n - 1] ?? WORLD_THEMES[0];
