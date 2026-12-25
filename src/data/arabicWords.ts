/*
 * Monde 3, les mots : un thème par leçon. Transcription comme au monde 2.
 * Contenu à faire relire par un arabophone avant une diffusion large.
 */
export type PictureIcon = 'home' | 'key' | 'bed' | 'bulb' | 'water' | 'nutrition' | 'fish' | 'egg' | 'cafe' | 'compass' | 'book';

/** Image du mot, seulement quand elle ne laisse aucun doute. */
export type Picture = { icon: PictureIcon } | { text: string } | { color: string };

export interface VocabWord {
  id: string;
  theme: string;
  ar: string;
  tr: string;
  fr: string;
  picture?: Picture;
}

type Row = [id: string, ar: string, tr: string, fr: string, picture?: Picture];
const icon = (name: PictureIcon): Picture => ({ icon: name });
const number = (text: string): Picture => ({ text });
const color = (value: string): Picture => ({ color: value });

const THEMES: Record<string, Row[]> = {
  politesse: [
    ['salam', 'سَلَام', 'salâm', 'paix, salut'],
    ['marhaban', 'مَرْحَبًا', 'marḥaban', 'bonjour, bienvenue'],
    ['shukran', 'شُكْرًا', 'choukran', 'merci'],
    ['afwan', 'عَفْوًا', 'ʿafwan', 'de rien'],
    ['naam', 'نَعَم', 'naʿam', 'oui'],
    ['la', 'لَا', 'lâ', 'non'],
    ['min-fadlik', 'مِنْ فَضْلِك', 'min faḍlik', 's’il te plaît'],
    ['maa-salama', 'مَعَ السَّلَامَة', 'maʿa s-salâma', 'au revoir'],
  ],
  famille: [
    ['ab', 'أَب', 'ab', 'père'],
    ['umm', 'أُمّ', 'oumm', 'mère'],
    ['akh', 'أَخ', 'akh', 'frère'],
    ['ukht', 'أُخْت', 'oukht', 'sœur'],
    ['ibn', 'اِبْن', 'ibn', 'fils'],
    ['bint', 'بِنْت', 'bint', 'fille'],
    ['jadd', 'جَدّ', 'jadd', 'grand-père'],
    ['jadda', 'جَدَّة', 'jadda', 'grand-mère'],
  ],
  maison: [
    ['bayt', 'بَيْت', 'bayt', 'maison', icon('home')],
    ['bab', 'بَاب', 'bâb', 'porte'],
    ['miftah', 'مِفْتَاح', 'miftâḥ', 'clé', icon('key')],
    ['nafidha', 'نَافِذَة', 'nâfidha', 'fenêtre'],
    ['sarir', 'سَرِير', 'sarîr', 'lit', icon('bed')],
    ['kursi', 'كُرْسِيّ', 'koursî', 'chaise'],
    ['misbah', 'مِصْبَاح', 'miṣbâḥ', 'lampe', icon('bulb')],
    ['matbakh', 'مَطْبَخ', 'maṭbakh', 'cuisine'],
  ],
  nourriture: [
    ['ma', 'مَاء', 'mâ’', 'eau', icon('water')],
    ['khubz', 'خُبْز', 'khoubz', 'pain'],
    ['halib', 'حَلِيب', 'ḥalîb', 'lait'],
    ['tamr', 'تَمْر', 'tamr', 'dattes'],
    ['tuffah', 'تُفَّاح', 'touffâḥ', 'pommes', icon('nutrition')],
    ['samak', 'سَمَك', 'samak', 'poisson', icon('fish')],
    ['bayd', 'بَيْض', 'bayḍ', 'œufs', icon('egg')],
    ['qahwa', 'قَهْوَة', 'qahwa', 'café', icon('cafe')],
  ],
  nombres: [
    ['n1', 'وَاحِد', 'wâḥid', 'un', number('1')],
    ['n2', 'اِثْنَان', 'ithnân', 'deux', number('2')],
    ['n3', 'ثَلَاثَة', 'thalâtha', 'trois', number('3')],
    ['n4', 'أَرْبَعَة', 'arbaʿa', 'quatre', number('4')],
    ['n5', 'خَمْسَة', 'khamsa', 'cinq', number('5')],
    ['n6', 'سِتَّة', 'sitta', 'six', number('6')],
    ['n7', 'سَبْعَة', 'sabʿa', 'sept', number('7')],
    ['n8', 'ثَمَانِيَة', 'thamâniya', 'huit', number('8')],
    ['n9', 'تِسْعَة', 'tisʿa', 'neuf', number('9')],
    ['n10', 'عَشَرَة', 'ʿachara', 'dix', number('10')],
  ],
  couleurs: [
    ['abyad', 'أَبْيَض', 'abyaḍ', 'blanc', color('#ffffff')],
    ['aswad', 'أَسْوَد', 'aswad', 'noir', color('#000000')],
    ['ahmar', 'أَحْمَر', 'aḥmar', 'rouge', color('#d8342c')],
    ['akhdar', 'أَخْضَر', 'akhḍar', 'vert', color('#2f9e44')],
    ['azraq', 'أَزْرَق', 'azraq', 'bleu', color('#2563eb')],
    ['asfar', 'أَصْفَر', 'aṣfar', 'jaune', color('#ffd91a')],
    ['bunni', 'بُنِّيّ', 'bounnî', 'marron', color('#7b4a24')],
    ['ramadi', 'رَمَادِيّ', 'ramâdî', 'gris', color('#8d9299')],
  ],
  priere: [
    ['masjid', 'مَسْجِد', 'masjid', 'mosquée'],
    ['salat', 'صَلَاة', 'ṣalât', 'prière'],
    ['wudu', 'وُضُوء', 'wouḍoû’', 'ablutions'],
    ['adhan', 'أَذَان', 'adhân', 'appel à la prière'],
    ['qibla', 'قِبْلَة', 'qibla', 'direction de la prière', icon('compass')],
    ['imam', 'إِمَام', 'imâm', 'imam'],
    ['quran', 'قُرْآن', 'qour’ân', 'Coran', icon('book')],
    ['sujud', 'سُجُود', 'soujoûd', 'prosternation'],
  ],
};

export const VOCAB: readonly VocabWord[] = Object.entries(THEMES).flatMap(([theme, rows]) =>
  rows.map(([id, ar, tr, fr, picture]) => ({ id: `mot-${id}`, theme, ar, tr, fr, ...(picture ? { picture } : {}) })),
);
export const wordById = (id: string) => VOCAB.find((w) => w.id === id);
export const themeWords = (theme: string) => VOCAB.filter((w) => w.theme === theme).map((w) => w.id);
