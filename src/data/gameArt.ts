import { artLabel, artPath, categoryOf } from '@/utils/gameArt';

/**
 * Toutes les images livrées avec le jeu (`src/assets/`). Vite donne pour chaque fichier la même
 * adresse que les imports des écrans : c'est elle qui sert à substituer un remplacement.
 */
export interface GameArt {
  /** Chemin sous `src/assets/`, ex. « world/elements/arbre.webp ». */
  path: string;
  url: string;
  name: string;
  category: string;
}

const files = import.meta.glob<string>('../assets/**/*.{webp,png,jpg,jpeg}', { eager: true, import: 'default' });

export const GAME_ART: GameArt[] = Object.entries(files)
  .map(([key, url]) => {
    const path = artPath(key);
    return { path, url, name: artLabel(path), category: categoryOf(path).id };
  })
  .sort((a, b) => a.path.localeCompare(b.path, 'fr', { numeric: true }));

export const artByPath = (path: string) => GAME_ART.find((a) => a.path === path) ?? null;
