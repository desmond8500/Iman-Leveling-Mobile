/** Rayons de la Bibliothèque du Savoir : chacun mène à une partie de l'application. */
export interface LibraryShelf {
  id: string;
  title: string;
  text: string;
  /** Icône (nom d'icône ionicons, résolu par le composant). */
  icon: 'book' | 'chat' | 'person' | 'columns' | 'heart' | 'star';
  /** Page ouverte par « Lire plus… » ; absent pour le rayon des bonnes actions (leçons du parcours). */
  to?: string;
  /** Second lien éventuel. */
  more?: { label: string; to: string };
}

export const LIBRARY_SHELVES: readonly LibraryShelf[] = [
  {
    id: 'coran',
    title: 'Le Coran',
    text: "Le Coran est la parole d'Allah, guidance pour toute l'humanité. Lis les 114 sourates en arabe, en phonétique et en français.",
    icon: 'book',
    to: '/tabs/quran',
  },
  {
    id: 'prophetes',
    title: 'Les Prophètes',
    text: 'Les invocations des prophètes Ibrahim, Moussa, Younous et des autres, telles que le Coran les rapporte.',
    icon: 'person',
    to: '/tabs/adhkar?tab=citadelle',
  },
  {
    id: 'hadiths',
    title: 'Les Hadiths',
    text: 'Les paroles du Prophète ﷺ : un hadith chaque jour, des thèmes et tes favoris.',
    icon: 'chat',
    to: '/tabs/reminders',
  },
  {
    id: 'actions',
    title: 'Les Bonnes Actions',
    text: 'Les leçons des rencontres que tu as réussies dans le parcours.',
    icon: 'heart',
  },
  {
    id: 'piliers',
    title: 'Les Piliers',
    text: "Les cinq piliers de l'islam, base de la pratique, et les six piliers de la foi.",
    icon: 'columns',
    to: '/tabs/topics/piliers-islam',
    more: { label: 'Piliers de la foi', to: '/tabs/topics/piliers-foi' },
  },
  {
    id: 'noms',
    title: "Les Noms d'Allah",
    text: "Les 99 plus beaux noms d'Allah, leur sens et la manière de les invoquer.",
    icon: 'star',
    to: '/tabs/names',
  },
];
