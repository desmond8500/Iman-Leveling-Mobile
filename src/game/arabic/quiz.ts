import { itemsOf, LESSONS, LETTERS, letterById, letterForms, type ArabicLesson, type ArabicLetter } from '@/data/arabic';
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

export interface Choice {
  id: string;
  text: string;
  /** Nom lu par les lecteurs d'écran quand le texte seul est ambigu. */
  label?: string;
}

export interface Question {
  kind: LetterKind | RuleKind;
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
  word: { ar: string; tr: string; fr: string };
}

export function cardOf(id: string): Card | undefined {
  const l = letterById(id);
  if (l) return { kicker: 'Nouvelle lettre', glyph: l.char, name: l.name, text: l.sound, forms: letterForms(l), tip: l.joins ? undefined : 'Cette lettre ne s’attache jamais à la suivante.', say: l.nameAr, word: l.word };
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

/** Question sur une lettre ou une règle ; `variant` choisit le type parmi ceux qu'elle accepte. */
export function makeQuestion(id: string, variant: number, known: readonly string[], rng: () => number): Question {
  const letter = letterById(id);
  if (letter) return letterQuestion(letter, variant, known, rng);
  const rule = ruleById(id);
  if (!rule) throw new Error(`Élément inconnu : ${id}`);
  return ruleQuestion(rule, variant, rng);
}

/** Fabrique des questions en évitant de reposer deux fois la même dans une partie. */
function maker(known: readonly string[], rng: () => number) {
  const seen = new Set<string>();
  return (id: string, variant: number): Question => {
    let q = makeQuestion(id, variant, known, rng);
    const key = () => `${q.kind}/${q.prompt}/${q.answer}`;
    for (let i = 1; i < 12 && seen.has(key()); i++) q = makeQuestion(id, variant + Math.floor(i / 4), known, rng);
    seen.add(key());
    return q;
  };
}

export const LESSON_SIZE = 10;
export const BOSS_SIZE = 14;
export const DAILY_SIZE = 8;

/** Leçon : les nouveautés deux par deux, suivies de trois questions, puis un mélange jusqu'à dix. */
export function buildLesson(lesson: ArabicLesson, rng: () => number): Step[] {
  const ask = (make: ReturnType<typeof maker>, id: string, v: number): Step => ({ type: 'question', question: make(id, v) });
  if (lesson.boss) {
    const items = itemsOf(lesson.world);
    const make = maker(items, rng);
    return shuffle(items, rng).slice(0, BOSS_SIZE).map((id, i) => ask(make, id, i));
  }
  const known = [...LESSONS.slice(0, LESSONS.indexOf(lesson)).flatMap((l) => l.items), ...lesson.items];
  const make = maker(known, rng);
  const steps: Step[] = [];
  let asked = 0;
  for (let i = 0; i < lesson.items.length; i += 2) {
    const pair = lesson.items.slice(i, i + 2);
    steps.push(...pair.map((item): Step => ({ type: 'learn', item })));
    [0, 1, 3].forEach((v, k) => steps.push(ask(make, pair[k % pair.length], v)));
    asked += 3;
  }
  const mix = shuffle(lesson.items, rng);
  for (let i = 0; asked < LESSON_SIZE; i++, asked++) steps.push(ask(make, mix[i % mix.length], i + 2));
  return steps;
}

/** Quiz du jour : ce qui est déjà appris, les points fragiles d'abord. */
export function buildDaily(known: readonly string[], weakness: (id: string) => number, rng: () => number): Question[] {
  if (!known.length) return [];
  const make = maker(known, rng);
  const ranked = known.map((id) => ({ id, w: weakness(id) + rng() })).sort((a, b) => b.w - a.w);
  return Array.from({ length: DAILY_SIZE }, (_, i) => make(ranked[i % ranked.length].id, i + Math.floor(i / 4)));
}
