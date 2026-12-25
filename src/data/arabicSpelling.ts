/*
 * Monde 2, l'orthographe : signes et règles d'écriture, mots d'exemple.
 * Transcription à la française (ou, ch) ; ^ marque une voyelle longue, ’ la hamza, ʿ le ʿayn.
 * Contenu à faire relire par un arabophone avant une diffusion large.
 */
export interface Word {
  ar: string;
  tr: string;
  fr: string;
  /** Lectures fausses proposées en piège. */
  wrong: readonly [string, string, string];
}

/** Syllabe écrite et sa lecture. */
export type Syllable = readonly [ar: string, tr: string];

export type RuleKind = 'read' | 'write' | 'word' | 'build' | 'joined' | 'spot' | 'finish';

export interface SpellingRule {
  id: string;
  glyph: string;
  name: string;
  text: string;
  tip?: string;
  kinds: readonly RuleKind[];
  /** Mots qui illustrent la règle ; le premier est montré sur la carte. */
  words: readonly Word[];
  /** Syllabe juste et trois pièges, pour une consonne et une autre consonne. */
  syllables?: (c: Consonant, other: Consonant) => { good: Syllable; bad: readonly Syllable[] };
}

export type Consonant = readonly [ar: string, tr: string];
/** Consonnes faciles à transcrire, pour fabriquer les syllabes. */
export const CONSONANTS: readonly Consonant[] = [['ب', 'b'], ['ت', 't'], ['د', 'd'], ['س', 's'], ['م', 'm'], ['ل', 'l'], ['ن', 'n'], ['ك', 'k'], ['ف', 'f'], ['ر', 'r']];

const w = (ar: string, tr: string, fr: string, ...wrong: [string, string, string]): Word => ({ ar, tr, fr, wrong });

const W = {
  jamal: w('جَمَل', 'jamal', 'chameau', 'jamil', 'joumal', 'jamoul'),
  qalam: w('قَلَم', 'qalam', 'stylo', 'qalim', 'qoulam', 'qilam'),
  inab: w('عِنَب', 'ʿinab', 'raisin', 'ʿanab', 'ʿounab', 'ʿanib'),
  rajul: w('رَجُل', 'rajoul', 'homme', 'rajal', 'rijal', 'roujoul'),
  kutub: w('كُتُب', 'koutoub', 'livres', 'katab', 'kitib', 'koutab'),
  samak: w('سَمَك', 'samak', 'poisson', 'simak', 'samouk', 'soumak'),
  bab: w('بَاب', 'bâb', 'porte', 'bab', 'bîb', 'boûb'),
  dar: w('دَار', 'dâr', 'maison', 'dar', 'dîr', 'doûr'),
  kitab: w('كِتَاب', 'kitâb', 'livre', 'kitab', 'katîb', 'koutoûb'),
  fil: w('فِيل', 'fîl', 'éléphant', 'fil', 'fâl', 'foûl'),
  halib: w('حَلِيب', 'ḥalîb', 'lait', 'ḥalib', 'ḥâlib', 'ḥaloûb'),
  nur: w('نُور', 'noûr', 'lumière', 'nour', 'nâr', 'nîr'),
  suq: w('سُوق', 'soûq', 'marché', 'souq', 'sâq', 'sîq'),
  qalb: w('قَلْب', 'qalb', 'cœur', 'qalab', 'qalib', 'qoulb'),
  shams: w('شَمْس', 'chams', 'soleil', 'chamas', 'chamis', 'choums'),
  sukkar: w('سُكَّر', 'soukkar', 'sucre', 'soukar', 'sakkar', 'soukkour'),
  rabb: w('رَبّ', 'rabb', 'Seigneur', 'rab', 'ribb', 'râb'),
  shukran: w('شُكْرًا', 'choukran', 'merci', 'choukrin', 'choukroun', 'choukr'),
  baytin: w('بَيْتٍ', 'baytin', "(d')une maison", 'baytan', 'baytoun', 'bayt'),
  kitabun: w('كِتَابٌ', 'kitâboun', 'un livre', 'kitâban', 'kitâbin', 'kitâb'),
  bayt: w('بَيْت', 'bayt', 'maison', 'bayat', 'bît', 'boyt'),
  zayt: w('زَيْت', 'zayt', 'huile', 'zayat', 'zît', 'zout'),
  sama: w('سَمَاء', 'samâ’', 'ciel', 'samâ', 'sama’', 'simâ’'),
  ma: w('مَاء', 'mâ’', 'eau', 'mâ', 'ma’', 'mî’'),
  ras: w('رَأْس', 'ra’s', 'tête', 'râs', 'ras', 'ra’as'),
  sual: w('سُؤَال', 'sou’âl', 'question', 'souwâl', 'sou’al', 'sa’âl'),
  madrasa: w('مَدْرَسَة', 'madrasa', 'école', 'madarasa', 'madrasat', 'moudrisa'),
  shajara: w('شَجَرَة', 'chajara', 'arbre', 'chajra', 'chajjara', 'choujara'),
  warda: w('وَرْدَة', 'warda', 'rose', 'warada', 'wardi', 'wourda'),
  sayyara: w('سَيَّارَة', 'sayyâra', 'voiture', 'sayâra', 'sayyara', 'siyâra'),
};
export const SPELLING_WORDS: readonly Word[] = Object.values(W);

/** Signes, écrits par leur code pour rester lisibles ici. */
const A = '\u064E', I = '\u0650', U = '\u064F', SUKUN = '\u0652', SHADDA = '\u0651', AN = '\u064B', IN = '\u064D', UN = '\u064C';
const TATWEEL = 'ـ';

const short = (c: Consonant): Record<'a' | 'i' | 'u', Syllable> => ({ a: [c[0] + A, `${c[1]}a`], i: [c[0] + I, `${c[1]}i`], u: [c[0] + U, `${c[1]}ou`] });
const long = (c: Consonant): Record<'a' | 'i' | 'u', Syllable> => ({ a: [`${c[0]}${A}ا`, `${c[1]}â`], i: [`${c[0]}${I}ي`, `${c[1]}î`], u: [`${c[0]}${U}و`, `${c[1]}oû`] });
const tanwin = (c: Consonant): Record<'a' | 'i' | 'u', Syllable> => ({ a: [`${c[0]}${AN}ا`, `${c[1]}an`], i: [c[0] + IN, `${c[1]}in`], u: [c[0] + UN, `${c[1]}oun`] });
const after = (c: Consonant, mark: string, tr: string): Syllable => [`أ${A}${c[0]}${mark}`, `a${tr}`];

const VOWELS = ['a', 'i', 'u'] as const;
const others = (v: 'a' | 'i' | 'u') => VOWELS.filter((x) => x !== v);

const shortRule = (v: 'a' | 'i' | 'u') => (c: Consonant, o: Consonant) => ({ good: short(c)[v], bad: [...others(v).map((x) => short(c)[x]), short(o)[v]] });
const longRule = (v: 'a' | 'i' | 'u') => (c: Consonant) => ({ good: long(c)[v], bad: [short(c)[v], ...others(v).map((x) => long(c)[x])] });
const tanwinRule = (v: 'a' | 'i' | 'u') => (c: Consonant) => ({ good: tanwin(c)[v], bad: [short(c)[v], ...others(v).map((x) => tanwin(c)[x])] });

const SOUND: readonly RuleKind[] = ['read', 'write', 'word'];

export const RULES: readonly SpellingRule[] = [
  { id: 'fatha', glyph: TATWEEL + A, name: 'Fatha', text: 'Un petit trait au-dessus : on lit « a ».', kinds: SOUND, words: [W.jamal, W.qalam, W.samak], syllables: shortRule('a') },
  { id: 'kasra', glyph: TATWEEL + I, name: 'Kasra', text: 'Un petit trait en dessous : on lit « i ».', kinds: SOUND, words: [W.inab], syllables: shortRule('i') },
  { id: 'damma', glyph: TATWEEL + U, name: 'Damma', text: 'Une petite boucle au-dessus : on lit « ou ».', kinds: SOUND, words: [W.kutub, W.rajul], syllables: shortRule('u') },
  { id: 'long-a', glyph: `${TATWEEL}${A}ا`, name: 'Le « â » long', text: 'Fatha puis alif : le « a » dure deux temps.', tip: 'La longueur compte : elle peut changer le sens d’un mot.', kinds: SOUND, words: [W.bab, W.dar, W.kitab], syllables: longRule('a') },
  { id: 'long-i', glyph: `${TATWEEL}${I}ي`, name: 'Le « î » long', text: 'Kasra puis ya : le « i » dure deux temps.', kinds: SOUND, words: [W.fil, W.halib], syllables: longRule('i') },
  { id: 'long-u', glyph: `${TATWEEL}${U}و`, name: 'Le « oû » long', text: 'Damma puis waw : le « ou » dure deux temps.', kinds: SOUND, words: [W.nur, W.suq], syllables: longRule('u') },
  {
    id: 'sukun', glyph: TATWEEL + SUKUN, name: 'Soukoun', text: 'Un petit rond : la lettre n’a pas de voyelle.', kinds: SOUND, words: [W.qalb, W.shams],
    syllables: (c) => ({ good: after(c, SUKUN, c[1]), bad: [after(c, A, `${c[1]}a`), after(c, SHADDA + A, `${c[1]}${c[1]}a`), after(c, I, `${c[1]}i`)] }),
  },
  {
    id: 'shadda', glyph: TATWEEL + SHADDA, name: 'Chadda', text: 'Un petit « w » : la lettre est doublée, on appuie dessus.', kinds: SOUND, words: [W.sukkar, W.rabb],
    syllables: (c) => ({ good: after(c, SHADDA + A, `${c[1]}${c[1]}a`), bad: [after(c, A, `${c[1]}a`), after(c, SUKUN, c[1]), after(c, SHADDA + I, `${c[1]}${c[1]}i`)] }),
  },
  { id: 'tanwin-an', glyph: `${TATWEEL}${AN}ا`, name: 'Tanwin « an »', text: 'Deux fathas, souvent suivies d’un alif : on lit « an », en prononçant le n.', kinds: SOUND, words: [W.shukran], syllables: tanwinRule('a') },
  { id: 'tanwin-in', glyph: TATWEEL + IN, name: 'Tanwin « in »', text: 'Deux kasras à la fin du mot : on lit « in », en prononçant le n.', kinds: SOUND, words: [W.baytin], syllables: tanwinRule('i') },
  { id: 'tanwin-un', glyph: TATWEEL + UN, name: 'Tanwin « oun »', text: 'Deux dammas à la fin du mot : on lit « oun ».', tip: 'Le tanwin marque souvent un nom indéfini : « un », « une ».', kinds: SOUND, words: [W.kitabun], syllables: tanwinRule('u') },
  { id: 'join', glyph: 'قلم', name: 'Attacher les lettres', text: 'On écrit de droite à gauche. Chaque lettre change de forme pour toucher sa voisine.', tip: 'ق + ل + م', kinds: ['joined', 'build'], words: [W.qalam, W.jamal, W.shams, W.bayt, W.samak, W.kutub, W.qalb] },
  { id: 'nojoin', glyph: 'دار', name: 'Les six solitaires', text: 'Six lettres ne s’attachent jamais à la suivante : le mot fait une petite coupure.', tip: 'ا د ذ ر ز و', kinds: ['build', 'joined'], words: [W.dar, W.bab, W.kitab, W.rajul, W.nur, W.zayt] },
  { id: 'hamza', glyph: 'ء', name: 'Hamza', text: 'Un petit arrêt de la voix. Elle s’écrit seule, ou posée sur une lettre.', tip: 'أ  ؤ  ئ', kinds: ['spot', 'word', 'build'], words: [W.sama, W.ma, W.ras, W.sual] },
  { id: 'ta-marbuta', glyph: 'ة', name: 'Ta marbouta', text: 'Un ha avec deux points, à la fin de beaucoup de noms féminins.', tip: 'À la pause on entend « a » ; si la phrase continue, « at ».', kinds: ['finish', 'spot', 'word'], words: [W.madrasa, W.warda, W.shajara, W.sayyara] },
];

export const ruleById = (id: string) => RULES.find((r) => r.id === id);

/** Mot sans ses voyelles ni signes ; la hamza et le ta marbouta restent. */
export const bare = (ar: string) => ar.replace(/[\u064B-\u0652]/g, '');
