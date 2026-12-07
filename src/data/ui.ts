/**
 * Éléments d'interface de la planche de référence graphique : icônes (`icone-…`), boutons
 * (`bouton-…`), cartes de menu (`carte-…`) et cadres colorés (`cadre-…`).
 */
const ART = import.meta.glob('../assets/ui/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
export const uiArt = (name: string): string => ART[`../assets/ui/${name}.webp`] ?? '';

/** Palette de la planche (cartes et interface). */
export const PALETTE = {
  vert: '#16A34A',
  violet: '#8B5CF6',
  or: '#F59E0B',
  bleu: '#3B82F6',
  rose: '#EC4899',
  turquoise: '#14B8A6',
  creme: '#FFFAFC',
} as const;
