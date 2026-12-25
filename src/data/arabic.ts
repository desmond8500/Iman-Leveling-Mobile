/*
 * Apprentissage de l'arabe : les lettres, les leçons et le plan des mondes.
 * Contenu à faire relire par un arabophone avant une diffusion large.
 */
export interface ArabicLetter {
  id: string;
  char: string;
  /** Nom en transcription ; les points et accents distinguent les lettres proches (Ta / Ṭa, Ha / Ḥa). */
  name: string;
  /** Nom écrit en arabe, lu par la synthèse vocale. */
  nameAr: string;
  sound: string;
  /** S'attache à la lettre suivante ? Six lettres ne le font jamais. */
  joins: boolean;
  /** Lettres de même silhouette : meilleurs pièges des quiz. */
  family: string;
  word: { ar: string; tr: string; fr: string };
}

const L = (id: string, char: string, name: string, nameAr: string, sound: string, family: string, ar: string, tr: string, fr: string): ArabicLetter => ({
  id, char, name, nameAr, sound, family, joins: !'ادذرزو'.includes(char), word: { ar, tr, fr },
});

export const LETTERS: readonly ArabicLetter[] = [
  L('alif', 'ا', 'Alif', 'أَلِف', 'Allonge le son « a » ; porte souvent une hamza', 'trait', 'أَب', 'ab', 'père'),
  L('ba', 'ب', 'Ba', 'بَاء', 'b de « balle »', 'barque', 'بَاب', 'bâb', 'porte'),
  L('ta', 'ت', 'Ta', 'تَاء', 't de « table »', 'barque', 'تَمْر', 'tamr', 'dattes'),
  L('tha', 'ث', 'Tha', 'ثَاء', 'th anglais de « think »', 'barque', 'ثَوْب', 'thawb', 'vêtement'),
  L('jim', 'ج', 'Jim', 'جِيم', 'dj de « djellaba »', 'crochet', 'جَمَل', 'jamal', 'chameau'),
  L('hha', 'ح', 'Ḥa', 'حَاء', 'h soufflé du fond de la gorge', 'crochet', 'حَلِيب', 'ḥalîb', 'lait'),
  L('kha', 'خ', 'Kha', 'خَاء', 'kh, comme la jota espagnole', 'crochet', 'خُبْز', 'khubz', 'pain'),
  L('dal', 'د', 'Dal', 'دَال', 'd de « dune »', 'angle', 'دَار', 'dâr', 'maison'),
  L('dhal', 'ذ', 'Dhal', 'ذَال', 'th anglais de « this »', 'angle', 'ذَهَب', 'dhahab', 'or'),
  L('ra', 'ر', 'Ra', 'رَاء', 'r roulé, comme en espagnol', 'virgule', 'رَجُل', 'rajul', 'homme'),
  L('zay', 'ز', 'Zay', 'زَاي', 'z de « zèbre »', 'virgule', 'زَيْت', 'zayt', 'huile'),
  L('sin', 'س', 'Sin', 'سِين', 's de « soleil »', 'dents', 'سَمَك', 'samak', 'poisson'),
  L('chin', 'ش', 'Chin', 'شِين', 'ch de « chat »', 'dents', 'شَمْس', 'chams', 'soleil'),
  L('sad', 'ص', 'Ṣad', 'صَاد', 's épais, langue basse', 'boucle', 'صَلَاة', 'ṣalât', 'prière'),
  L('dad', 'ض', 'Ḍad', 'ضَاد', 'd épais, langue basse', 'boucle', 'ضَوْء', 'ḍaw’', 'lumière'),
  L('tta', 'ط', 'Ṭa', 'طَاء', 't épais, langue basse', 'mât', 'طَرِيق', 'ṭarîq', 'chemin'),
  L('zza', 'ظ', 'Ẓa', 'ظَاء', '« dh » épais, langue basse', 'mât', 'ظِلّ', 'ẓill', 'ombre'),
  L('ayn', 'ع', 'ʿAyn', 'عَيْن', 'son serré du fond de la gorge', 'œil', 'عَيْن', 'ʿayn', 'œil'),
  L('ghayn', 'غ', 'Ghayn', 'غَيْن', 'r français de « rue »', 'œil', 'غَيْمَة', 'ghayma', 'nuage'),
  L('fa', 'ف', 'Fa', 'فَاء', 'f de « fleur »', 'rond', 'فِيل', 'fîl', 'éléphant'),
  L('qaf', 'ق', 'Qaf', 'قَاف', 'k prononcé très en arrière', 'rond', 'قَلَم', 'qalam', 'stylo'),
  L('kaf', 'ك', 'Kaf', 'كَاف', 'k de « kilo »', 'haute', 'كِتَاب', 'kitâb', 'livre'),
  L('lam', 'ل', 'Lam', 'لَام', 'l de « lune »', 'haute', 'لَيْل', 'layl', 'nuit'),
  L('mim', 'م', 'Mim', 'مِيم', 'm de « main »', 'rond', 'مَاء', 'mâ’', 'eau'),
  L('nun', 'ن', 'Noun', 'نُون', 'n de « nid »', 'barque', 'نَجْم', 'najm', 'étoile'),
  L('ha', 'ه', 'Ha', 'هَاء', 'h expiré, comme en anglais', 'rond', 'هِلَال', 'hilâl', 'croissant de lune'),
  L('waw', 'و', 'Waw', 'وَاو', 'w de « wapiti », ou « ou » long', 'virgule', 'وَرْدَة', 'warda', 'rose'),
  L('ya', 'ي', 'Ya', 'يَاء', 'y de « yaourt », ou « i » long', 'barque', 'يَد', 'yad', 'main'),
];

export const letterById = (id: string) => LETTERS.find((l) => l.id === id);

/** Dessin de la lettre selon sa place dans le mot (le trait ـ montre l'attache). */
export function letterForms(l: ArabicLetter): Array<{ label: string; text: string }> {
  const t = 'ـ';
  return [
    { label: 'Début', text: l.joins ? l.char + t : l.char },
    { label: 'Milieu', text: l.joins ? t + l.char + t : t + l.char },
    { label: 'Fin', text: t + l.char },
  ];
}

export interface ArabicLesson {
  id: string;
  title: string;
  /** Lettres nouvelles ; vide pour le défi final, qui porte sur tout le monde 1. */
  letters: string[];
  boss?: boolean;
}

export const LESSONS: readonly ArabicLesson[] = [
  { id: 'l1', title: 'Le trait et les barques', letters: ['alif', 'ba', 'ta', 'tha'] },
  { id: 'l2', title: 'Les crochets', letters: ['jim', 'hha', 'kha', 'dal'] },
  { id: 'l3', title: 'Virgules et dents', letters: ['dhal', 'ra', 'zay', 'sin'] },
  { id: 'l4', title: 'Les sons épais', letters: ['chin', 'sad', 'dad', 'tta'] },
  { id: 'l5', title: 'Au fond de la gorge', letters: ['zza', 'ayn', 'ghayn', 'fa'] },
  { id: 'l6', title: 'Les grandes lettres', letters: ['qaf', 'kaf', 'lam', 'mim'] },
  { id: 'l7', title: 'Les dernières', letters: ['nun', 'ha', 'waw', 'ya'] },
  { id: 'boss1', title: 'Le gardien des lettres', letters: [], boss: true },
];

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);

/** Les cinq mondes ; seul le premier est jouable pour l'instant. */
export const WORLDS = [
  { n: 1, title: 'La vallée des lettres', text: 'Les 28 lettres : nom, son, formes', open: true },
  { n: 2, title: 'L’atelier du scribe', text: 'Orthographe : voyelles, attaches, hamza, chadda', open: false },
  { n: 3, title: 'Le souk des mots', text: 'Maison, famille, nourriture, nombres, prière', open: false },
  { n: 4, title: 'La caravane', text: 'Phrases et petits dialogues', open: false },
  { n: 5, title: 'La maison de la sagesse', text: 'Grammaire : genre, pluriel, verbes', open: false },
] as const;
