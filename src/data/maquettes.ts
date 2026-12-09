import { groupRepoMaquettes, type Maquette } from '@/utils/maquettes';

/**
 * Écrans du Parcours qui ont (ou auront) une maquette.
 * - `match` : adresses où l'écran s'affiche (un « / » final = toutes les adresses en dessous) ;
 * - `open` : adresse pour y aller depuis la page Maquettes (absente si l'écran dépend d'un contexte).
 * Pour ajouter un écran : une ligne ici, et un dossier `src/assets/maquettes/<id>/` pour ses images.
 */
export interface ParcoursScreen {
  id: string;
  label: string;
  hint: string;
  match: string[];
  open?: string;
}

export const PARCOURS_SCREENS: ParcoursScreen[] = [
  { id: 'accueil', label: 'Accueil du parcours', hint: 'Logo, Commencer, Paramètres', match: ['/tabs/rpg/start'], open: '/tabs/rpg/start' },
  { id: 'personnage', label: 'Choix du personnage', hint: 'Cartes des héros, nom', match: ['/tabs/rpg/character'], open: '/tabs/rpg/character?edit=1' },
  { id: 'parametres', label: 'Paramètres du jeu', hint: 'Onglets, réglages', match: ['/tabs/rpg/settings'], open: '/tabs/rpg/settings' },
  { id: 'monde', label: 'Carte du monde', hint: 'Terrain, bâtiments, quête', match: ['/tabs/rpg/monde'], open: '/tabs/rpg/monde' },
  { id: 'maison', label: 'Maison familiale', hint: 'Vue de dessus, RDC et R+1', match: ['/tabs/rpg/maison/'], open: '/tabs/rpg/maison/plan' },
  { id: 'ville', label: 'Ville Lumière', hint: 'Ville, HUD, bibliothèque', match: ['/tabs/rpg'], open: '/tabs/rpg' },
  { id: 'lieu', label: 'Lieu et rencontres', hint: 'Écran d’un lieu du parcours', match: ['/tabs/rpg/place/'], open: '/tabs/rpg/place/maison' },
  { id: 'question', label: 'Question', hint: 'Choix multiples', match: ['/tabs/rpg/q/'] },
  { id: 'lecon', label: 'Leçon', hint: 'Après une mauvaise réponse', match: ['/tabs/rpg/lesson/'] },
];

export const PARCOURS_SCREEN_IDS = PARCOURS_SCREENS.map((s) => s.id);

export const screenById = (id: string) => PARCOURS_SCREENS.find((s) => s.id === id) ?? null;

/** Maquettes livrées avec l'application (dossier `src/assets/maquettes/<écran>/`). */
const files = import.meta.glob<string>('../assets/maquettes/*/*.{webp,png,jpg,jpeg}', {
  eager: true,
  query: '?url',
  import: 'default',
});

export const REPO_MAQUETTES: Record<string, Maquette[]> = groupRepoMaquettes(files);
