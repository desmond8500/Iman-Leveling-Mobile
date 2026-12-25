/*
 * Apprentissage de l'arabe : les lettres, les leçons et le plan des mondes.
 * Contenu à faire relire par un arabophone avant une diffusion large.
 */
import { themePhrases } from './arabicPhrases';
import { themeWords } from './arabicWords';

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
  L('kha', 'خ', 'Kha', 'خَاء', 'kh, comme la jota espagnole', 'crochet', 'خُبْز', 'khoubz', 'pain'),
  L('dal', 'د', 'Dal', 'دَال', 'd de « dune »', 'angle', 'دَار', 'dâr', 'maison'),
  L('dhal', 'ذ', 'Dhal', 'ذَال', 'th anglais de « this »', 'angle', 'ذَهَب', 'dhahab', 'or'),
  L('ra', 'ر', 'Ra', 'رَاء', 'r roulé, comme en espagnol', 'virgule', 'رَجُل', 'rajoul', 'homme'),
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
  world: number;
  title: string;
  /** Lettres ou règles nouvelles ; vide pour le défi final, qui porte sur tout le monde. */
  items: readonly string[];
  boss?: boolean;
  /** Mot écrit sur la pièce, quand la première nouveauté est trop longue. */
  glyph?: string;
}

export const LESSONS: readonly ArabicLesson[] = [
  { id: 'l1', world: 1, title: 'Le trait et les barques', items: ['alif', 'ba', 'ta', 'tha'] },
  { id: 'l2', world: 1, title: 'Les crochets', items: ['jim', 'hha', 'kha', 'dal'] },
  { id: 'l3', world: 1, title: 'Virgules et dents', items: ['dhal', 'ra', 'zay', 'sin'] },
  { id: 'l4', world: 1, title: 'Les sons épais', items: ['chin', 'sad', 'dad', 'tta'] },
  { id: 'l5', world: 1, title: 'Au fond de la gorge', items: ['zza', 'ayn', 'ghayn', 'fa'] },
  { id: 'l6', world: 1, title: 'Les grandes lettres', items: ['qaf', 'kaf', 'lam', 'mim'] },
  { id: 'l7', world: 1, title: 'Les dernières', items: ['nun', 'ha', 'waw', 'ya'] },
  { id: 'boss1', world: 1, title: 'Le gardien des lettres', items: [], boss: true },
  { id: 'o1', world: 2, title: 'Les voyelles courtes', items: ['fatha', 'kasra', 'damma'] },
  { id: 'o2', world: 2, title: 'Les voyelles longues', items: ['long-a', 'long-i', 'long-u'] },
  { id: 'o3', world: 2, title: 'Silence et double', items: ['sukun', 'shadda'] },
  { id: 'o4', world: 2, title: 'Le tanwin', items: ['tanwin-an', 'tanwin-in', 'tanwin-un'] },
  { id: 'o5', world: 2, title: 'Attacher les lettres', items: ['join', 'nojoin'] },
  { id: 'o6', world: 2, title: 'Hamza et ta marbouta', items: ['hamza', 'ta-marbuta'] },
  { id: 'boss2', world: 2, title: 'Le défi du scribe', items: [], boss: true },
  { id: 'm1', world: 3, title: 'Politesse', items: themeWords('politesse') },
  { id: 'm2', world: 3, title: 'La famille', items: themeWords('famille') },
  { id: 'm3', world: 3, title: 'La maison', items: themeWords('maison') },
  { id: 'm4', world: 3, title: 'La nourriture', items: themeWords('nourriture') },
  { id: 'm5', world: 3, title: 'Les nombres de 1 à 10', items: themeWords('nombres') },
  { id: 'm6', world: 3, title: 'Les couleurs', items: themeWords('couleurs') },
  { id: 'm7', world: 3, title: 'La mosquée et la prière', items: themeWords('priere') },
  { id: 'boss3', world: 3, title: 'Le défi du marchand', items: [], boss: true },
  { id: 'p1', world: 4, title: 'Saluer', items: themePhrases('saluer'), glyph: 'سلام' },
  { id: 'p2', world: 4, title: 'Présenter sa famille', items: themePhrases('famille'), glyph: 'أبي' },
  { id: 'p3', world: 4, title: 'Dans la maison', items: themePhrases('maison'), glyph: 'بيت' },
  { id: 'p4', world: 4, title: 'À table', items: themePhrases('table'), glyph: 'ماء' },
  { id: 'p5', world: 4, title: 'Décrire et compter', items: themePhrases('compter'), glyph: 'خمسة' },
  { id: 'p6', world: 4, title: 'À la mosquée', items: themePhrases('mosquee'), glyph: 'مسجد' },
  { id: 'boss4', world: 4, title: 'Le défi du voyageur', items: [], boss: true },
  { id: 'g1', world: 5, title: 'Masculin et féminin', items: ['g-feminin', 'g-accord', 'g-ceci'], glyph: 'ـة' },
  { id: 'g2', world: 5, title: 'Le et un', items: ['g-le', 'g-un', 'g-solaire'], glyph: 'الـ' },
  { id: 'g3', world: 5, title: 'Mon, ton, son', items: ['g-mon', 'g-ton', 'g-son-lui', 'g-son-elle'], glyph: 'ـي' },
  { id: 'g4', world: 5, title: 'Moi, toi, lui', items: ['g-moi', 'g-toi', 'g-lui'], glyph: 'أنا' },
  { id: 'g5', world: 5, title: 'Le verbe au présent', items: ['g-je', 'g-tu', 'g-il', 'g-nous'], glyph: 'أكتب' },
  { id: 'g6', world: 5, title: 'Un, deux, plusieurs', items: ['g-deux', 'g-pluriel-m', 'g-pluriel-f', 'g-pluriel-brise'], glyph: 'كتب' },
  { id: 'boss5', world: 5, title: 'Le défi du savant', items: [], boss: true },
];

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
export const lessonsOf = (world: number) => LESSONS.filter((l) => l.world === world);
export const itemsOf = (world: number) => lessonsOf(world).flatMap((l) => l.items);

/** Les cinq mondes, un par mosaïque ; `open` : déjà jouable dans cette version. */
export const WORLDS = [
  { n: 1, short: 'Lettres', title: 'La mosaïque des lettres', text: 'Les 28 lettres : nom, son, formes', unit: 'lettres', open: true },
  { n: 2, short: 'Écriture', title: 'La mosaïque de l’écriture', text: 'Voyelles, attaches, hamza, chadda', unit: 'règles', open: true },
  { n: 3, short: 'Mots', title: 'La mosaïque des mots', text: 'Politesse, famille, maison, nourriture, nombres, couleurs, prière', unit: 'mots', open: true },
  { n: 4, short: 'Phrases', title: 'La mosaïque des phrases', text: 'Saluer, présenter sa famille, demander, compter, prier', unit: 'phrases', open: true },
  { n: 5, short: 'Grammaire', title: 'La mosaïque de la grammaire', text: 'Féminin, articles, possessifs, pronoms, présent, pluriels', unit: 'règles', open: true },
] as const;
