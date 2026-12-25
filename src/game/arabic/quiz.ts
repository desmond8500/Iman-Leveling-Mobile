import { itemsOf, LESSONS, LETTERS, letterById, letterForms, type ArabicLesson, type ArabicLetter } from '@/data/arabic';
import { grammarById, type Drill, type Form, type GrammarRule } from '@/data/arabicGrammar';
import { PHRASES, phraseById, type Phrase, type PhrasePart } from '@/data/arabicPhrases';
import { VOCAB, wordById, type Picture, type VocabWord } from '@/data/arabicWords';
import { bare, CONSONANTS, ruleById, SPELLING_WORDS, type RuleKind, type SpellingRule, type Word } from '@/data/arabicSpelling';

/** Hasard reproductible : même graine, même suite (quiz du jour stable, tests). */
export function seeded(seed: string): () => number {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(list: readonly T[], rng: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type LetterKind = 'find' | 'name' | 'form' | 'letterWord';
export const LETTER_KINDS: readonly LetterKind[] = ['find', 'name', 'form', 'letterWord'];

/** Un mot : son sens, son écriture, son image, son écoute, ou des paires à relier. */
export type WordKind = 'meaning' | 'translate' | 'picture' | 'listen' | 'pairs';

/** Une phrase : son sens, sa traduction, ses mots à remettre en ordre, un mot à retrouver, son écoute. */
export type PhraseKind = 'meaning' | 'translate' | 'order' | 'gap' | 'listen';

/** Une règle de grammaire : du français vers l'arabe, l'inverse, une phrase à trou, une lecture. */
export type GrammarKind = 'toFrench' | 'toArabic' | 'complete' | 'reading';

export interface Pair {
  id: string;
  ar: string;
  fr: string;
}

export interface Choice {
  id: string;
  text: string;
  /** Nom lu par les lecteurs d'écran quand le texte seul est ambigu. */
  label?: string;
}

export interface Question {
  kind: LetterKind | RuleKind | WordKind | PhraseKind | GrammarKind;
  /** Lettre ou règle travaillée. */
  item: string;
  /** Rang du type de question, pour en refaire une semblable après une erreur. */
  variant: number;
  title: string;
  /** Texte montré en grand ; vide pour « construire un mot ». */
  prompt: string;
  promptArabic: boolean;
  hint?: string;
  choices: Choice[];
  choicesArabic: boolean;
  /** Identifiant du bon choix, ou mot attendu pour « construire un mot ». */
  answer: string;
  /** Lettres à poser, pour « construire un mot ». */
  tiles?: string[];
  /** Phrase : textes plus longs, et des mots à poser au lieu de lettres. */
  sentence?: boolean;
  /** Image à la place du texte, pour un mot. */
  picture?: Picture;
  /** Paires à relier, et ordre d'affichage des sens. */
  pairs?: Pair[];
  order?: number[];
  /** Texte lu à voix haute ; `spoiler` : seulement après la réponse. */
  say: string;
  spoiler: boolean;
  /** Bonne réponse rappelée après une erreur. */
  correction: { ar: string; text: string };
}

export type Step = { type: 'learn'; item: string } | { type: 'question'; question: Question };

/** Carte de présentation d'une lettre ou d'une règle. */
export interface Card {
  kicker: string;
  glyph: string;
  name: string;
  text: string;
  tip?: string;
  forms?: Array<{ label: string; text: string }>;
  say: string;
  /** Exemple, pour une lettre ou une règle. */
  word?: { ar: string; tr: string; fr: string };
  picture?: Picture;
  /** Phrase découpée mot à mot. */
  parts?: readonly PhrasePart[];
}

export function cardOf(id: string): Card | undefined {
  const l = letterById(id);
  if (l) return { kicker: 'Nouvelle lettre', glyph: l.char, name: l.name, text: l.sound, forms: letterForms(l), tip: l.joins ? undefined : 'Cette lettre ne s’attache jamais à la suivante.', say: l.nameAr, word: l.word };
  const w = wordById(id);
  if (w) return { kicker: 'Nouveau mot', glyph: w.ar, name: w.fr, text: w.tr, say: w.ar, picture: w.picture };
  const p = phraseById(id);
  if (p) return { kicker: 'Nouvelle phrase', glyph: p.ar, name: p.fr, text: p.tr, tip: p.tip, say: p.ar, parts: p.parts };
  const g = grammarById(id);
  if (g) return { kicker: 'Nouvelle règle', glyph: g.glyph, name: g.name, text: g.text, tip: g.tip, say: g.examples[g.examples.length - 1].ar, forms: g.examples.map((x) => ({ label: x.fr, text: x.ar })) };
  const r = ruleById(id);
  return r && { kicker: 'Nouvelle règle', glyph: r.glyph, name: r.name, text: r.text, tip: r.tip, say: r.words[0].ar, word: r.words[0] };
}

const pickOne = <T>(list: readonly T[], rng: () => number): T => list[Math.floor(rng() * list.length)];

/** Trois pièges : même silhouette d'abord, puis lettres déjà vues, puis le reste. */
function letterTraps(l: ArabicLetter, known: readonly string[], rng: () => number): ArabicLetter[] {
  const rank = (x: ArabicLetter) => (x.family === l.family ? 0 : 2) + (known.includes(x.id) ? 0 : 1);
  return shuffle(LETTERS.filter((x) => x.id !== l.id), rng)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 3);
}

function letterQuestion(l: ArabicLetter, variant: number, known: readonly string[], rng: () => number): Question {
  const kind = LETTER_KINDS[variant % LETTER_KINDS.length];
  const named = kind === 'name';
  const base = {
    kind, variant, item: l.id, answer: l.id, choicesArabic: !named,
    choices: shuffle([l, ...letterTraps(l, known, rng)], rng).map((x) => ({ id: x.id, text: named ? x.name : x.char, label: x.name })),
    correction: { ar: l.char, text: l.name },
  };
  switch (kind) {
    case 'find':
      return { ...base, title: 'Trouve la lettre', prompt: l.name, promptArabic: false, hint: l.sound, say: l.nameAr, spoiler: false };
    case 'name':
      return { ...base, title: 'Quelle est cette lettre ?', prompt: l.char, promptArabic: true, say: l.nameAr, spoiler: true };
    case 'form':
      return { ...base, title: 'Quelle lettre se cache ici ?', prompt: letterForms(l)[l.joins ? Math.floor(rng() * 2) : 2].text, promptArabic: true, say: l.nameAr, spoiler: true };
    case 'letterWord':
      return { ...base, title: 'Par quelle lettre commence ce mot ?', prompt: l.word.ar, promptArabic: true, hint: `${l.word.tr} · ${l.word.fr}`, say: l.word.ar, spoiler: false };
  }
}

const asChoice = (text: string): Choice => ({ id: text, text });
const gloss = (x: Word) => `${x.tr} · ${x.fr}`;

function ruleQuestion(r: SpellingRule, variant: number, rng: () => number): Question {
  const kind = r.kinds[variant % r.kinds.length];
  const word = pickOne(r.words, rng);
  const base = { kind, variant, item: r.id };
  const about = { say: word.ar, correction: { ar: word.ar, text: gloss(word) } };
  switch (kind) {
    case 'read':
    case 'write': {
      const [c, other] = shuffle(CONSONANTS, rng);
      const { good, bad } = r.syllables!(c, other);
      const reading = kind === 'read';
      return {
        ...base, title: reading ? 'Comment ça se lit ?' : 'Comment ça s’écrit ?', prompt: good[reading ? 0 : 1], promptArabic: reading,
        choices: shuffle([good, ...bad], rng).map((s) => ({ ...asChoice(s[reading ? 1 : 0]), label: s[1] })), choicesArabic: !reading, answer: good[reading ? 1 : 0],
        say: good[0], spoiler: reading, correction: { ar: good[0], text: good[1] },
      };
    }
    case 'word':
      return { ...base, ...about, title: 'Lis ce mot', prompt: word.ar, promptArabic: true, hint: word.fr, choices: shuffle([word.tr, ...word.wrong], rng).map(asChoice), choicesArabic: false, answer: word.tr, spoiler: true };
    case 'build': {
      const target = bare(word.ar);
      const extra = shuffle(CONSONANTS.map((c) => c[0]).filter((c) => !target.includes(c)), rng).slice(0, 2);
      return { ...base, ...about, title: 'Construis le mot, de droite à gauche', prompt: '', promptArabic: true, hint: gloss(word), choices: [], choicesArabic: true, answer: target, tiles: shuffle([...target, ...extra], rng), spoiler: false };
    }
    case 'joined': {
      const target = bare(word.ar);
      const pool = [...new Set(SPELLING_WORDS.map((x) => bare(x.ar)))].filter((x) => x !== target);
      // Pièges de même longueur d'abord, avec le plus de lettres en commun.
      const score = (x: string) => Math.abs(x.length - target.length) * 3 - [...x].filter((c) => target.includes(c)).length;
      const traps = shuffle(pool, rng).sort((a, b) => score(a) - score(b)).slice(0, 3);
      return { ...base, ...about, title: 'Quel mot forment ces lettres ?', prompt: [...target].join(' '), promptArabic: true, choices: shuffle([target, ...traps], rng).map(asChoice), choicesArabic: true, answer: target, spoiler: true };
    }
    case 'spot': {
      const has = (x: Word) => (r.id === 'hamza' ? /[ءأؤئإ]/ : /ة/).test(x.ar);
      const traps = shuffle(SPELLING_WORDS.filter((x) => !has(x)), rng).slice(0, 3);
      return { ...base, ...about, title: r.id === 'hamza' ? 'Quel mot contient une hamza ?' : 'Quel mot finit par un ta marbouta ?', prompt: r.glyph, promptArabic: true, choices: shuffle([word, ...traps], rng).map((x) => ({ ...asChoice(x.ar), label: x.tr })), choicesArabic: true, answer: word.ar, spoiler: true };
    }
    case 'finish':
      return { ...base, ...about, title: 'Quelle lettre termine ce mot ?', prompt: `${word.ar.slice(0, -1)}ـ…`, promptArabic: true, hint: gloss(word), choices: shuffle(['ة', 'ت', 'ه', 'ا'], rng).map(asChoice), choicesArabic: true, answer: 'ة', spoiler: false };
  }
}

/** Mots du même thème d'abord, puis mots déjà vus, puis le reste. */
function wordTraps(w: VocabWord, known: readonly string[], rng: () => number, count = 3): VocabWord[] {
  const rank = (x: VocabWord) => (x.theme === w.theme ? 0 : 2) + (known.includes(x.id) ? 0 : 1);
  return shuffle(VOCAB.filter((x) => x.id !== w.id), rng)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, count);
}

function wordQuestion(w: VocabWord, variant: number, known: readonly string[], rng: () => number, voice: boolean): Question {
  const kinds: WordKind[] = ['meaning', 'translate', ...(w.picture ? (['picture'] as const) : []), ...(voice ? (['listen'] as const) : [])];
  const kind = variant === PAIRS ? 'pairs' : kinds[variant % kinds.length];
  const base = { kind, variant, item: w.id, answer: w.id, say: w.ar, correction: { ar: w.ar, text: `${w.tr} · ${w.fr}` } };
  if (kind === 'pairs') {
    const pairs = shuffle([w, ...wordTraps(w, known, rng)], rng).map(({ id, ar, fr }) => ({ id, ar, fr }));
    return { ...base, title: 'Relie chaque mot à son sens', prompt: '', promptArabic: false, choices: [], choicesArabic: false, answer: 'ok', pairs, order: shuffle([0, 1, 2, 3], rng), spoiler: true };
  }
  const list = shuffle([w, ...wordTraps(w, known, rng)], rng);
  const inFrench = list.map((x) => ({ id: x.id, text: x.fr }));
  const inArabic = list.map((x) => ({ id: x.id, text: x.ar, label: x.tr }));
  switch (kind) {
    case 'meaning':
      return { ...base, title: 'Que veut dire ce mot ?', prompt: w.ar, promptArabic: true, hint: w.tr, choices: inFrench, choicesArabic: false, spoiler: false };
    case 'translate':
      return { ...base, title: 'Comment dit-on ?', prompt: w.fr, promptArabic: false, choices: inArabic, choicesArabic: true, spoiler: true };
    case 'picture':
      return { ...base, title: 'Quel est ce mot ?', prompt: '', promptArabic: false, picture: w.picture, choices: inArabic, choicesArabic: true, spoiler: true };
    case 'listen':
      return { ...base, title: 'Quel mot entends-tu ?', prompt: '', promptArabic: false, choices: inFrench, choicesArabic: false, spoiler: false };
  }
}

/** Mots d'autres phrases, au sens différent de tous ceux de la phrase. */
function partTraps(p: Phrase, rng: () => number, count: number): PhrasePart[] {
  const out: PhrasePart[] = [];
  const pool = shuffle(PHRASES.filter((x) => !x.whole && x.id !== p.id), rng).sort((a, b) => Number(b.theme === p.theme) - Number(a.theme === p.theme));
  for (const x of shuffle(pool.slice(0, 12).flatMap((y) => y.parts), rng)) {
    if (out.length === count) break;
    if ([...p.parts, ...out].every((y) => y.fr !== x.fr && bare(y.ar) !== bare(x.ar))) out.push(x);
  }
  return out;
}

function phraseQuestion(p: Phrase, variant: number, rng: () => number, voice: boolean): Question {
  const kinds: PhraseKind[] = [...(p.whole ? (['meaning', 'translate'] as const) : (['meaning', 'order', 'gap', 'translate'] as const)), ...(voice ? (['listen'] as const) : [])];
  const kind = kinds[variant % kinds.length];
  const base = { kind, variant, item: p.id, answer: p.id, say: p.ar, sentence: true, correction: { ar: p.ar, text: `${p.tr} · ${p.fr}` } };
  if (kind === 'order') {
    const tiles = shuffle([...p.parts, ...partTraps(p, rng, 2)], rng).map((x) => x.ar);
    return { ...base, title: 'Construis la phrase, de droite à gauche', prompt: p.fr, promptArabic: false, hint: p.tr, choices: [], choicesArabic: true, answer: p.parts.map((x) => x.ar).join(' '), tiles, spoiler: true };
  }
  if (kind === 'gap') {
    const missing = Math.floor(rng() * p.parts.length);
    const word = p.parts[missing];
    return {
      ...base, title: 'Quel mot manque ?', prompt: p.parts.map((x, i) => (i === missing ? '……' : x.ar)).join(' ') + (p.ar.endsWith('؟') ? '؟' : ''), promptArabic: true, hint: p.fr,
      choices: shuffle([word, ...partTraps(p, rng, 3)], rng).map((x) => asChoice(x.ar)), choicesArabic: true, answer: word.ar, spoiler: true,
    };
  }
  const traps = shuffle(PHRASES.filter((x) => x.id !== p.id), rng).sort((a, b) => Number(b.theme === p.theme) - Number(a.theme === p.theme)).slice(0, 3);
  const list = shuffle([p, ...traps], rng);
  const inFrench = list.map((x) => ({ id: x.id, text: x.fr }));
  switch (kind) {
    case 'meaning':
      return { ...base, title: 'Que veut dire cette phrase ?', prompt: p.ar, promptArabic: true, hint: p.tr, choices: inFrench, choicesArabic: false, spoiler: false };
    case 'translate':
      return { ...base, title: 'Comment dit-on ?', prompt: p.fr, promptArabic: false, choices: list.map((x) => ({ id: x.id, text: x.ar, label: x.tr })), choicesArabic: true, spoiler: true };
    case 'listen':
      return { ...base, title: 'Quelle phrase entends-tu ?', prompt: '', promptArabic: false, choices: inFrench, choicesArabic: false, spoiler: false };
  }
}

function grammarQuestion(g: GrammarRule, variant: number, rng: () => number): Question {
  const base = { variant, item: g.id, sentence: true };
  const fix = (x: Form) => ({ say: x.ar, correction: { ar: x.ar, text: `${x.tr} · ${x.fr}` } });
  // Toutes les questions possibles sur la règle ; `variant` alterne les genres, le hasard choisit le mot.
  const drills: Array<() => Question>[] = [
    g.cells.map(({ row, col }) => (): Question => ({
      ...base, ...fix(row[col]), kind: 'toFrench', title: 'Que veut dire ce mot ?', prompt: row[col].ar, promptArabic: true, hint: row[col].tr,
      choices: shuffle(row, rng).map((x) => ({ ...asChoice(x.fr) })), choicesArabic: false, answer: row[col].fr, spoiler: false,
    })),
    g.cells.map(({ row, col }) => (): Question => ({
      ...base, ...fix(row[col]), kind: 'toArabic', title: 'Comment dit-on ?', prompt: row[col].fr, promptArabic: false,
      choices: shuffle(row, rng).map((x) => ({ ...asChoice(x.ar), label: x.tr })), choicesArabic: true, answer: row[col].ar, spoiler: true,
    })),
    ...([['complete', g.gaps], ['reading', g.readings]] as const).map(([kind, list]) =>
      (list ?? []).map((d: Drill) => (): Question => ({
        ...base, ...fix(d.full), kind, title: kind === 'complete' ? 'Complète la phrase' : 'Comment ça se lit ?', prompt: d.prompt, promptArabic: true, hint: d.hint,
        choices: shuffle([d.good, ...d.bad], rng).map(asChoice), choicesArabic: kind === 'complete', answer: d.good, spoiler: true,
      })),
    ),
  ].filter((list) => list.length);
  return pickOne(drills[variant % drills.length], rng)();
}

/** Variante réservée aux paires à relier. */
export const PAIRS = 100;

/** Question sur une lettre, une règle, un mot ou une phrase ; `variant` choisit le type parmi ceux qu'elle accepte. */
export function makeQuestion(id: string, variant: number, known: readonly string[], rng: () => number, voice = false): Question {
  const word = wordById(id);
  if (word) return wordQuestion(word, variant, known, rng, voice);
  const phrase = phraseById(id);
  if (phrase) return phraseQuestion(phrase, variant, rng, voice);
  const grammar = grammarById(id);
  if (grammar) return grammarQuestion(grammar, variant, rng);
  const letter = letterById(id);
  if (letter) return letterQuestion(letter, variant, known, rng);
  const rule = ruleById(id);
  if (!rule) throw new Error(`Élément inconnu : ${id}`);
  return ruleQuestion(rule, variant, rng);
}

/** Fabrique des questions en évitant de reposer deux fois la même dans une partie. */
function maker(known: readonly string[], rng: () => number, voice: boolean) {
  const seen = new Set<string>();
  return (id: string, variant: number): Question => {
    let q = makeQuestion(id, variant, known, rng, voice);
    const key = () => `${q.kind}/${q.prompt}/${q.answer}`;
    for (let i = 1; i < 12 && seen.has(key()); i++) q = makeQuestion(id, variant + Math.floor(i / 4), known, rng, voice);
    seen.add(key());
    return q;
  };
}

export const LESSON_SIZE = 10;
export const WORDS_LESSON_SIZE = 13;
export const BOSS_SIZE = 14;
export const DAILY_SIZE = 8;

/**
 * Leçon : les nouveautés deux par deux, suivies de questions, puis un mélange. Une leçon de mots en
 * présente huit ou dix, une leçon de phrases six : deux questions par paire seulement ; des mots à relier
 * terminent les leçons de mots.
 * `voice` : l'appareil a une voix arabe, on peut donc demander de reconnaître un mot entendu.
 */
export function buildLesson(lesson: ArabicLesson, rng: () => number, voice = false): Step[] {
  const ask = (make: ReturnType<typeof maker>, id: string, v: number): Step => ({ type: 'question', question: make(id, v) });
  if (lesson.boss) {
    const items = itemsOf(lesson.world);
    const make = maker(items, rng, voice);
    return shuffle(items, rng).slice(0, BOSS_SIZE).map((id, i) => ask(make, id, i));
  }
  const known = [...LESSONS.slice(0, LESSONS.indexOf(lesson)).flatMap((l) => l.items), ...lesson.items];
  const make = maker(known, rng, voice);
  const long = lesson.items.length > 4;
  const steps: Step[] = [];
  let asked = 0;
  for (let i = 0; i < lesson.items.length; i += 2) {
    const pair = lesson.items.slice(i, i + 2);
    steps.push(...pair.map((item): Step => ({ type: 'learn', item })));
    const variants = long ? [0, 1] : [0, 1, 3];
    variants.forEach((v, k) => steps.push(ask(make, pair[k % pair.length], v)));
    asked += variants.length;
  }
  const mix = shuffle(lesson.items, rng);
  const size = long ? WORDS_LESSON_SIZE - 1 : LESSON_SIZE;
  for (let i = 0; asked < size; i++, asked++) steps.push(ask(make, mix[i % mix.length], i + 2));
  if (long && wordById(mix[0])) steps.push(ask(make, mix[mix.length - 1], PAIRS));
  return steps;
}

/** Quiz du jour : ce qui est déjà appris, les points fragiles d'abord. */
export function buildDaily(known: readonly string[], weakness: (id: string) => number, rng: () => number, voice = false): Question[] {
  if (!known.length) return [];
  const make = maker(known, rng, voice);
  const ranked = known.map((id) => ({ id, w: weakness(id) + rng() })).sort((a, b) => b.w - a.w);
  return Array.from({ length: DAILY_SIZE }, (_, i) => make(ranked[i % ranked.length].id, i + Math.floor(i / 4)));
}
