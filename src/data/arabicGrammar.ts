/*
 * Monde 5, la grammaire. Chaque règle s'appuie sur un tableau de formes : quatre formes d'un même mot
 * (ma maison, ta maison…), dont une seule répond à la question. Les mots isolés sont écrits comme à la
 * pause. Contenu à faire relire par un arabophone avant une diffusion large.
 */
export interface Form {
  ar: string;
  tr: string;
  fr: string;
}
/** Phrase à trou, ou lecture : une bonne réponse et trois mauvaises. */
export interface Drill {
  prompt: string;
  hint?: string;
  good: string;
  bad: readonly [string, string, string];
  /** Phrase complète, rappelée après une erreur. */
  full: Form;
}
export interface GrammarRule {
  id: string;
  glyph: string;
  name: string;
  text: string;
  tip?: string;
  /** Formes comparées sur la carte. */
  examples: readonly Form[];
  /** Lignes de tableau et colonne travaillée. */
  cells: ReadonlyArray<{ row: readonly Form[]; col: number }>;
  gaps?: readonly Drill[];
  /** Lectures : écrit en arabe, choix en transcription. */
  readings?: readonly Drill[];
}

const f = (ar: string, tr: string, fr: string): Form => ({ ar, tr, fr });
const col = (rows: readonly (readonly Form[])[], c: number) => rows.map((row) => ({ row, col: c }));

/** Un, le, mon, ton. */
const NOUNS = [
  [f('بَيْتٌ', 'baytoun', 'une maison'), f('الْبَيْت', 'al-bayt', 'la maison'), f('بَيْتِي', 'baytî', 'ma maison'), f('بَيْتُك', 'baytouk', 'ta maison')],
  [f('كِتَابٌ', 'kitâboun', 'un livre'), f('الْكِتَاب', 'al-kitâb', 'le livre'), f('كِتَابِي', 'kitâbî', 'mon livre'), f('كِتَابُك', 'kitâbouk', 'ton livre')],
  [f('قَلَمٌ', 'qalamoun', 'un stylo'), f('الْقَلَم', 'al-qalam', 'le stylo'), f('قَلَمِي', 'qalamî', 'mon stylo'), f('قَلَمُك', 'qalamouk', 'ton stylo')],
  [f('بَابٌ', 'bâboun', 'une porte'), f('الْبَاب', 'al-bâb', 'la porte'), f('بَابِي', 'bâbî', 'ma porte'), f('بَابُك', 'bâbouk', 'ta porte')],
  [f('مِفْتَاحٌ', 'miftâḥoun', 'une clé'), f('الْمِفْتَاح', 'al-miftâḥ', 'la clé'), f('مِفْتَاحِي', 'miftâḥî', 'ma clé'), f('مِفْتَاحُك', 'miftâḥouk', 'ta clé')],
];
/** Mon, ton, son (à lui), son (à elle). */
const OWNERS = [
  [f('بَيْتِي', 'baytî', 'ma maison'), f('بَيْتُك', 'baytouk', 'ta maison'), f('بَيْتُه', 'baytouh', 'sa maison, à lui'), f('بَيْتُهَا', 'baytouhâ', 'sa maison, à elle')],
  [f('كِتَابِي', 'kitâbî', 'mon livre'), f('كِتَابُك', 'kitâbouk', 'ton livre'), f('كِتَابُه', 'kitâbouh', 'son livre, à lui'), f('كِتَابُهَا', 'kitâbouhâ', 'son livre, à elle')],
  [f('قَلَمِي', 'qalamî', 'mon stylo'), f('قَلَمُك', 'qalamouk', 'ton stylo'), f('قَلَمُه', 'qalamouh', 'son stylo, à lui'), f('قَلَمُهَا', 'qalamouhâ', 'son stylo, à elle')],
  [f('أُمِّي', 'oummî', 'ma mère'), f('أُمُّك', 'oummouk', 'ta mère'), f('أُمُّه', 'oummouh', 'sa mère, à lui'), f('أُمُّهَا', 'oummouhâ', 'sa mère, à elle')],
  [f('أُخْتِي', 'oukhtî', 'ma sœur'), f('أُخْتُك', 'oukhtouk', 'ta sœur'), f('أُخْتُه', 'oukhtouh', 'sa sœur, à lui'), f('أُخْتُهَا', 'oukhtouhâ', 'sa sœur, à elle')],
];
/** Personnes : un, une, des (masculin), des (féminin). */
const PEOPLE = [
  [f('مُعَلِّم', 'mouʿallim', 'un enseignant'), f('مُعَلِّمَة', 'mouʿallima', 'une enseignante'), f('مُعَلِّمُون', 'mouʿallimoûn', 'des enseignants'), f('مُعَلِّمَات', 'mouʿallimât', 'des enseignantes')],
  [f('مُسْلِم', 'mouslim', 'un musulman'), f('مُسْلِمَة', 'mouslima', 'une musulmane'), f('مُسْلِمُون', 'mouslimoûn', 'des musulmans'), f('مُسْلِمَات', 'mouslimât', 'des musulmanes')],
  [f('لَاعِب', 'lâʿib', 'un joueur'), f('لَاعِبَة', 'lâʿiba', 'une joueuse'), f('لَاعِبُون', 'lâʿiboûn', 'des joueurs'), f('لَاعِبَات', 'lâʿibât', 'des joueuses')],
  [f('خَيَّاط', 'khayyâṭ', 'un couturier'), f('خَيَّاطَة', 'khayyâṭa', 'une couturière'), f('خَيَّاطُون', 'khayyâṭoûn', 'des couturiers'), f('خَيَّاطَات', 'khayyâṭât', 'des couturières')],
];
/** Objets : un, deux, plusieurs, le. */
const COUNTS = [
  [f('كِتَاب', 'kitâb', 'un livre'), f('كِتَابَان', 'kitâbân', 'deux livres'), f('كُتُب', 'koutoub', 'des livres'), f('الْكِتَاب', 'al-kitâb', 'le livre')],
  [f('قَلَم', 'qalam', 'un stylo'), f('قَلَمَان', 'qalamân', 'deux stylos'), f('أَقْلَام', 'aqlâm', 'des stylos'), f('الْقَلَم', 'al-qalam', 'le stylo')],
  [f('بَاب', 'bâb', 'une porte'), f('بَابَان', 'bâbân', 'deux portes'), f('أَبْوَاب', 'abwâb', 'des portes'), f('الْبَاب', 'al-bâb', 'la porte')],
  [f('بَيْت', 'bayt', 'une maison'), f('بَيْتَان', 'baytân', 'deux maisons'), f('بُيُوت', 'bouyoût', 'des maisons'), f('الْبَيْت', 'al-bayt', 'la maison')],
  [f('مَسْجِد', 'masjid', 'une mosquée'), f('مَسْجِدَان', 'masjidân', 'deux mosquées'), f('مَسَاجِد', 'masâjid', 'des mosquées'), f('الْمَسْجِد', 'al-masjid', 'la mosquée')],
];
/** Je, tu, il, nous. */
const VERBS = [
  [f('أَكْتُب', 'aktoub', 'j’écris'), f('تَكْتُب', 'taktoub', 'tu écris'), f('يَكْتُب', 'yaktoub', 'il écrit'), f('نَكْتُب', 'naktoub', 'nous écrivons')],
  [f('أَشْرَب', 'achrab', 'je bois'), f('تَشْرَب', 'tachrab', 'tu bois'), f('يَشْرَب', 'yachrab', 'il boit'), f('نَشْرَب', 'nachrab', 'nous buvons')],
  [f('أَقْرَأ', 'aqra’', 'je lis'), f('تَقْرَأ', 'taqra’', 'tu lis'), f('يَقْرَأ', 'yaqra’', 'il lit'), f('نَقْرَأ', 'naqra’', 'nous lisons')],
  [f('أَذْهَب', 'adhhab', 'je vais'), f('تَذْهَب', 'tadhhab', 'tu vas'), f('يَذْهَب', 'yadhhab', 'il va'), f('نَذْهَب', 'nadhhab', 'nous allons')],
  [f('أَسْمَع', 'asmaʿ', 'j’entends'), f('تَسْمَع', 'tasmaʿ', 'tu entends'), f('يَسْمَع', 'yasmaʿ', 'il entend'), f('نَسْمَع', 'nasmaʿ', 'nous entendons')],
];
const ANA = f('أَنَا', 'ana', 'moi, je'), NAHNOU = f('نَحْنُ', 'naḥnou', 'nous');
const ANTA = f('أَنْتَ', 'anta', 'toi, à un homme'), ANTI = f('أَنْتِ', 'anti', 'toi, à une femme'), ANTOUM = f('أَنْتُمْ', 'antoum', 'vous');
const HOUWA = f('هُوَ', 'houwa', 'lui, il'), HIYA = f('هِيَ', 'hiya', 'elle'), HOUM = f('هُمْ', 'houm', 'eux, ils');

/** Trou au début ou à la fin d'une phrase. */
const gap = (prompt: string, good: string, bad: [string, string, string], tr: string, fr: string): Drill => ({ prompt, hint: fr, good, bad, full: f(prompt.replace('……', good), tr, fr) });
const reading = (ar: string, fr: string, good: string, ...bad: [string, string, string]): Drill => ({ prompt: ar, hint: fr, good, bad, full: f(ar, good, fr) });

export const GRAMMAR: readonly GrammarRule[] = [
  {
    id: 'g-feminin', glyph: 'ـَة', name: 'Le féminin', text: 'Pour passer au féminin, on ajoute souvent un ta marbouta : le mot finit par le son « a ».',
    tip: 'Ce n’est pas toujours le cas : « oumm », la mère, est féminin sans ta marbouta.', examples: [PEOPLE[0][0], PEOPLE[0][1]], cells: col(PEOPLE, 1),
  },
  {
    id: 'g-accord', glyph: 'كَبِيرَة', name: 'L’accord', text: 'L’adjectif vient après le nom et prend le même genre que lui.', tip: 'On dit « maison grande », et non « grande maison ».',
    examples: [f('بَيْتٌ كَبِير', 'baytoun kabîr', 'une grande maison'), f('سَيَّارَةٌ كَبِيرَة', 'sayyâratoun kabîra', 'une grande voiture')], cells: [],
    gaps: [
      gap('سَيَّارَةٌ ……', 'كَبِيرَة', ['كَبِير', 'صَغِير', 'جَمِيل'], 'sayyâratoun kabîra', 'une grande voiture'),
      gap('بَيْتٌ ……', 'كَبِير', ['كَبِيرَة', 'صَغِيرَة', 'جَمِيلَة'], 'baytoun kabîr', 'une grande maison'),
      gap('مَدْرَسَةٌ ……', 'صَغِيرَة', ['صَغِير', 'كَبِير', 'جَمِيل'], 'madrasatoun ṣaghîra', 'une petite école'),
      gap('بَابٌ ……', 'صَغِير', ['صَغِيرَة', 'كَبِيرَة', 'جَمِيلَة'], 'bâboun ṣaghîr', 'une petite porte'),
      gap('وَرْدَةٌ ……', 'جَمِيلَة', ['جَمِيل', 'صَغِير', 'كَبِير'], 'wardatoun jamîla', 'une jolie rose'),
      gap('كِتَابٌ ……', 'جَمِيل', ['جَمِيلَة', 'صَغِيرَة', 'كَبِيرَة'], 'kitâboun jamîl', 'un joli livre'),
    ],
  },
  {
    id: 'g-ceci', glyph: 'هٰذَا', name: 'Voici, c’est', text: 'hâdhâ montre un nom masculin, hâdhihi un nom féminin.', tip: 'C’est le genre du mot arabe qui compte, pas celui du mot français.',
    examples: [f('هٰذَا كِتَاب', 'hâdhâ kitâb', 'c’est un livre'), f('هٰذِهِ وَرْدَة', 'hâdhihi warda', 'c’est une rose')], cells: [],
    gaps: [
      gap('…… كِتَاب', 'هٰذَا', ['هٰذِهِ', 'أَيْنَ', 'فِي'], 'hâdhâ kitâb', 'c’est un livre'),
      gap('…… وَرْدَة', 'هٰذِهِ', ['هٰذَا', 'أَيْنَ', 'عَلَى'], 'hâdhihi warda', 'c’est une rose'),
      gap('…… بَيْت', 'هٰذَا', ['هٰذِهِ', 'فِي', 'كَيْفَ'], 'hâdhâ bayt', 'c’est une maison'),
      gap('…… شَجَرَة', 'هٰذِهِ', ['هٰذَا', 'فِي', 'أَيْنَ'], 'hâdhihi chajara', 'c’est un arbre'),
      gap('…… مَسْجِد', 'هٰذَا', ['هٰذِهِ', 'إِلَى', 'أَيْنَ'], 'hâdhâ masjid', 'c’est une mosquée'),
      gap('…… سَيَّارَة', 'هٰذِهِ', ['هٰذَا', 'كَيْفَ', 'فِي'], 'hâdhihi sayyâra', 'c’est une voiture'),
    ],
  },
  {
    id: 'g-le', glyph: 'الْـ', name: 'Le, la, les', text: 'On colle « al- » au début du mot. Il est le même pour tous les genres.', examples: [NOUNS[0][0], NOUNS[0][1]], cells: col(NOUNS, 1),
  },
  {
    id: 'g-un', glyph: 'ـٌ', name: 'Un, une', text: 'Il n’y a pas de petit mot pour « un » : c’est le tanwin, à la fin, qui le dit.', tip: 'Jamais les deux ensemble : « al- » au début chasse le tanwin de la fin.',
    examples: [NOUNS[1][0], NOUNS[1][1]], cells: col(NOUNS, 0),
  },
  {
    id: 'g-solaire', glyph: 'الشَّـ', name: 'Les lettres solaires', text: 'Devant certaines lettres, le « l » de « al- » ne s’entend plus : la lettre suivante est doublée.',
    tip: 'On le voit à l’écrit : la lettre porte une chadda.', examples: [f('الشَّمْس', 'ach-chams', 'le soleil'), f('الْقَمَر', 'al-qamar', 'la lune')], cells: [],
    readings: [
      reading('الشَّمْس', 'le soleil', 'ach-chams', 'al-chams', 'chams', 'achams'),
      reading('الْقَمَر', 'la lune', 'al-qamar', 'aq-qamar', 'qamar', 'aqamar'),
      reading('النُّور', 'la lumière', 'an-noûr', 'al-noûr', 'noûr', 'anoûr'),
      reading('الْبَيْت', 'la maison', 'al-bayt', 'ab-bayt', 'bayt', 'abayt'),
      reading('السَّلَام', 'la paix', 'as-salâm', 'al-salâm', 'salâm', 'asalâm'),
      reading('الْكِتَاب', 'le livre', 'al-kitâb', 'ak-kitâb', 'kitâb', 'akitâb'),
      reading('الرَّجُل', 'l’homme', 'ar-rajoul', 'al-rajoul', 'rajoul', 'arajoul'),
    ],
  },
  {
    id: 'g-mon', glyph: 'ـِي', name: 'Mon, ma', text: 'On ajoute un « î » à la fin du mot.', examples: [OWNERS[0][0], OWNERS[1][0]], cells: col(OWNERS, 0),
  },
  {
    id: 'g-ton', glyph: 'ـُك', name: 'Ton, ta', text: 'On ajoute un kaf à la fin du mot : « -ouk ».', tip: 'En détaillant : « -ouka » à un homme, « -ouki » à une femme.', examples: [OWNERS[0][1], OWNERS[1][1]], cells: col(OWNERS, 1),
  },
  {
    id: 'g-son-lui', glyph: 'ـُه', name: 'Son, sa : à lui', text: 'On ajoute un ha à la fin du mot : « -ouh ».', tip: 'L’arabe précise toujours si c’est à lui ou à elle.', examples: [OWNERS[0][2], OWNERS[1][2]], cells: col(OWNERS, 2),
  },
  {
    id: 'g-son-elle', glyph: 'ـُهَا', name: 'Son, sa : à elle', text: 'Le même ha, suivi d’un alif : « -ouhâ ».', examples: [OWNERS[0][3], OWNERS[1][3]], cells: col(OWNERS, 3),
  },
  {
    id: 'g-moi', glyph: 'أَنَا', name: 'Moi et nous', text: 'ana veut dire « je », naḥnou « nous ». Ils ne changent pas selon le genre.', tip: 'Pas de verbe « être » : « moi musulman » veut dire « je suis musulman ».', examples: [ANA, NAHNOU],
    cells: [{ row: [ANA, NAHNOU, HOUWA, HIYA], col: 0 }, { row: [ANA, NAHNOU, ANTOUM, HOUM], col: 1 }],
    gaps: [
      gap('…… مُسْلِم', 'أَنَا', ['نَحْنُ', 'هِيَ', 'هُمْ'], 'ana mouslim', 'je suis musulman'),
      gap('…… فِي الْمَسْجِد', 'نَحْنُ', ['أَنَا', 'هُوَ', 'هُمْ'], 'naḥnou fi l-masjid', 'nous sommes à la mosquée'),
    ],
  },
  {
    id: 'g-toi', glyph: 'أَنْتَ', name: 'Toi et vous', text: 'anta à un homme, anti à une femme, antoum à plusieurs personnes.', tip: 'Seule la dernière voyelle change entre anta et anti.', examples: [ANTA, ANTI, ANTOUM],
    cells: [{ row: [ANTA, ANTI, ANTOUM, HOUWA], col: 0 }, { row: [ANTA, ANTI, ANTOUM, HIYA], col: 1 }, { row: [ANTA, ANTI, ANTOUM, NAHNOU], col: 2 }],
  },
  {
    id: 'g-lui', glyph: 'هُوَ', name: 'Lui, elle, eux', text: 'houwa pour « il », hiya pour « elle », houm pour « ils ».', examples: [HOUWA, HIYA, HOUM],
    cells: [{ row: [HOUWA, HIYA, HOUM, ANA], col: 0 }, { row: [HOUWA, HIYA, HOUM, ANTI], col: 1 }, { row: [HOUWA, HIYA, HOUM, NAHNOU], col: 2 }],
    gaps: [
      gap('…… مُعَلِّمَة', 'هِيَ', ['هُوَ', 'هُمْ', 'نَحْنُ'], 'hiya mouʿallima', 'elle est enseignante'),
      gap('…… مُعَلِّم', 'هُوَ', ['هِيَ', 'هُمْ', 'نَحْنُ'], 'houwa mouʿallim', 'il est enseignant'),
      gap('…… فِي الْبَيْت', 'هُمْ', ['هُوَ', 'هِيَ', 'أَنَا'], 'houm fi l-bayt', 'ils sont à la maison'),
    ],
  },
  {
    id: 'g-je', glyph: 'أَ…', name: 'Je', text: 'Au présent, c’est le début du verbe qui change. Pour « je », il commence par « a ».', tip: 'Dans une phrase qui continue, on entend un « ou » à la fin : achrabou l-mâ’.', examples: [VERBS[0][0], VERBS[1][0]], cells: col(VERBS, 0),
  },
  {
    id: 'g-tu', glyph: 'تَـ', name: 'Tu', text: 'Pour « tu », le verbe commence par « ta ».', tip: 'C’est la forme pour parler à un homme. « Elle » commence aussi par « ta » : le contexte aide.', examples: [VERBS[0][1], VERBS[1][1]], cells: col(VERBS, 1),
  },
  {
    id: 'g-il', glyph: 'يَـ', name: 'Il', text: 'Pour « il », le verbe commence par « ya ».', examples: [VERBS[0][2], VERBS[1][2]], cells: col(VERBS, 2),
  },
  {
    id: 'g-nous', glyph: 'نَـ', name: 'Nous', text: 'Pour « nous », le verbe commence par « na », comme naḥnou.', examples: [VERBS[0][3], VERBS[1][3]], cells: col(VERBS, 3),
  },
  {
    id: 'g-deux', glyph: 'ـَان', name: 'Deux', text: 'L’arabe a une forme spéciale pour deux choses : on ajoute « -ân ».', tip: 'Pas besoin du nombre deux : la fin du mot suffit.', examples: [COUNTS[0][0], COUNTS[0][1]], cells: col(COUNTS, 1),
  },
  {
    id: 'g-pluriel-m', glyph: 'ـُون', name: 'Le pluriel en -oûn', text: 'Pour un groupe d’hommes, ou d’hommes et de femmes, on ajoute souvent « -oûn ».', examples: [PEOPLE[1][0], PEOPLE[1][2]], cells: col(PEOPLE, 2),
  },
  {
    id: 'g-pluriel-f', glyph: 'ـَات', name: 'Le pluriel en -ât', text: 'Au féminin, le ta marbouta laisse la place à « -ât ».', examples: [PEOPLE[1][1], PEOPLE[1][3]], cells: col(PEOPLE, 3),
  },
  {
    id: 'g-pluriel-brise', glyph: 'كُتُب', name: 'Le pluriel brisé', text: 'Beaucoup de mots changent de l’intérieur au pluriel. On les apprend un par un.', tip: 'Repère les trois lettres qui restent : k, t, b dans kitâb et koutoub.', examples: [COUNTS[0][0], COUNTS[0][2]], cells: col(COUNTS, 2),
  },
];
export const grammarById = (id: string) => GRAMMAR.find((r) => r.id === id);
