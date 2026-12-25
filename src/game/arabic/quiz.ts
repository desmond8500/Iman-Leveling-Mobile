import { LESSONS, LETTERS, letterById, letterForms, type ArabicLesson, type ArabicLetter } from '@/data/arabic';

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

export type QuestionKind = 'find' | 'name' | 'form' | 'word';
export const KINDS: readonly QuestionKind[] = ['find', 'name', 'form', 'word'];

export interface Question {
  kind: QuestionKind;
  /** Lettre attendue. */
  letter: string;
  title: string;
  /** Texte montré en grand (nom, lettre, forme ou mot). */
  prompt: string;
  promptArabic: boolean;
  hint?: string;
  /** Identifiants des lettres proposées. */
  choices: string[];
  choicesArabic: boolean;
}

export type Step = { type: 'learn'; letter: string } | { type: 'question'; question: Question };

/** Trois pièges : même silhouette d'abord, puis lettres déjà vues, puis le reste. */
function distractors(l: ArabicLetter, known: readonly string[], rng: () => number): string[] {
  const others = shuffle(LETTERS.filter((x) => x.id !== l.id), rng);
  const rank = (x: ArabicLetter) => (x.family === l.family ? 0 : 2) + (known.includes(x.id) ? 0 : 1);
  return others.sort((a, b) => rank(a) - rank(b)).slice(0, 3).map((x) => x.id);
}

export function makeQuestion(id: string, kind: QuestionKind, known: readonly string[], rng: () => number): Question {
  const l = letterById(id)!;
  const base = { kind, letter: id, choices: shuffle([id, ...distractors(l, known, rng)], rng), choicesArabic: kind !== 'name' };
  switch (kind) {
    case 'find':
      return { ...base, title: 'Trouve la lettre', prompt: l.name, promptArabic: false, hint: l.sound };
    case 'name':
      return { ...base, title: 'Quelle est cette lettre ?', prompt: l.char, promptArabic: true };
    case 'form':
      return { ...base, title: 'Quelle lettre se cache ici ?', prompt: letterForms(l)[l.joins ? Math.floor(rng() * 2) : 2].text, promptArabic: true };
    case 'word':
      return { ...base, title: 'Par quelle lettre commence ce mot ?', prompt: l.word.ar, promptArabic: true, hint: `${l.word.tr} · ${l.word.fr}` };
  }
}

const knownBefore = (lesson: ArabicLesson) => LESSONS.slice(0, LESSONS.indexOf(lesson)).flatMap((l) => l.letters);

/** Leçon : deux lettres, trois questions, deux lettres, trois questions, puis quatre de mélange. */
export function buildLesson(lesson: ArabicLesson, rng: () => number): Step[] {
  const before = knownBefore(lesson);
  if (lesson.boss) {
    return shuffle(before, rng)
      .slice(0, 14)
      .map((id, i) => ({ type: 'question', question: makeQuestion(id, KINDS[i % 4], before, rng) }));
  }
  const steps: Step[] = [];
  const known = [...before];
  for (const pair of [lesson.letters.slice(0, 2), lesson.letters.slice(2)]) {
    known.push(...pair);
    steps.push(...pair.map((letter): Step => ({ type: 'learn', letter })));
    const order: Array<[string, QuestionKind]> = [[pair[0], 'find'], [pair[1], 'name'], [pair[0], 'word']];
    steps.push(...order.map(([id, kind]): Step => ({ type: 'question', question: makeQuestion(id, kind, known, rng) })));
  }
  shuffle(lesson.letters, rng).forEach((id, i) => steps.push({ type: 'question', question: makeQuestion(id, (['form', 'name', 'word', 'find'] as const)[i % 4], known, rng) }));
  return steps;
}

export const DAILY_SIZE = 8;

/** Quiz du jour : les lettres apprises, les plus fragiles d'abord un peu plus souvent. */
export function buildDaily(known: readonly string[], weakness: (id: string) => number, rng: () => number): Question[] {
  if (!known.length) return [];
  const ranked = known.map((id) => ({ id, w: weakness(id) + rng() })).sort((a, b) => b.w - a.w);
  return Array.from({ length: DAILY_SIZE }, (_, i) => makeQuestion(ranked[i % ranked.length].id, KINDS[(i + Math.floor(i / 4)) % 4], known, rng));
}
