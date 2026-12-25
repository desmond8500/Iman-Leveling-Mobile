import { itemsOf, LESSONS, WORLDS } from '@/data/arabic';
import { addDays } from '@/utils/date';

/** Règles du parcours d'arabe. Les XP d'arabe sont à part : ils ne donnent pas de Hasanat. */
export const REWARDS = { correct: 5, lesson: 20, boss: 60, daily: 20, perfect: 10, replayFactor: 0.5 } as const;
/** Une protection de série gagnée tous les 7 jours, deux au maximum. */
export const SHIELD_EVERY = 7;
export const MAX_SHIELDS = 2;

export interface ArabicProgress {
  version: 1;
  xp: number;
  /** Étoiles (1 à 3) par leçon réussie. */
  stars: Record<string, number>;
  /** Réponses justes et fausses par lettre ou règle. */
  letters: Record<string, { ok: number; ko: number }>;
  streak: { count: number; best: number; last: string | null; shields: number };
  daily: { date: string; score: number } | null;
}

export const emptyArabic = (): ArabicProgress => ({
  version: 1, xp: 0, stars: {}, letters: {}, streak: { count: 0, best: 0, last: null, shields: 0 }, daily: null,
});

/** XP pour passer du niveau n au suivant. */
export const xpForLevel = (n: number) => Math.round(80 * n ** 1.15);

export function levelOf(xp: number): { level: number; into: number; next: number } {
  let level = 1;
  let into = xp;
  while (into >= xpForLevel(level)) into -= xpForLevel(level++);
  return { level, into, next: xpForLevel(level) };
}

export function starsFor(firstTry: number, total: number): number {
  const rate = total ? firstTry / total : 0;
  return rate >= 0.9 ? 3 : rate >= 0.7 ? 2 : 1;
}

/** Un défi final se gagne à partir de 2 étoiles (70 %) ; il valide alors tout son monde. */
export const BOSS_MIN_STARS = 2;

export const worldDone = (p: ArabicProgress, world: number) => LESSONS.some((l) => l.world === world && l.boss && !!p.stars[l.id]);
export const worldUnlocked = (p: ArabicProgress, world: number) => !!WORLDS[world - 1]?.open && (world === 1 || worldDone(p, world - 1));

/** Leçon jouable ? Le défi final l'est tout de suite : qui connaît déjà peut passer au monde suivant. */
export function isUnlocked(p: ArabicProgress, lessonId: string): boolean {
  const i = LESSONS.findIndex((l) => l.id === lessonId);
  const lesson = LESSONS[i];
  if (!lesson || !worldUnlocked(p, lesson.world)) return false;
  const first = LESSONS[i - 1]?.world !== lesson.world;
  return first || !!lesson.boss || worldDone(p, lesson.world) || !!p.stars[LESSONS[i - 1].id];
}
export const currentLesson = (p: ArabicProgress) => LESSONS.find((l) => !p.stars[l.id] && !worldDone(p, l.world));
/** Lettres et règles apprises, y compris celles d'un monde validé par son défi. */
export const knownItems = (p: ArabicProgress) => LESSONS.filter((l) => p.stars[l.id] || worldDone(p, l.world)).flatMap((l) => l.items);

/** Fragilité d'une lettre ou d'une règle : les erreurs pèsent, les bonnes réponses rassurent. */
export function weakness(p: ArabicProgress, id: string): number {
  const s = p.letters[id] ?? { ok: 0, ko: 0 };
  return (1 + 2 * s.ko) / (1 + s.ok);
}

/** Un jour manqué est couvert par une protection ; sinon la série repart à 1, sans perte d'XP. */
export function touchStreak(s: ArabicProgress['streak'], today: string): ArabicProgress['streak'] {
  if (s.last !== null && s.last >= today) return s;
  let { count, shields } = s;
  if (s.last === addDays(today, -1)) count += 1;
  else if (s.last === addDays(today, -2) && shields > 0) {
    shields -= 1;
    count += 1;
  } else count = 1;
  if (count % SHIELD_EVERY === 0) shields = Math.min(MAX_SHIELDS, shields + 1);
  return { count, shields, best: Math.max(s.best, count), last: today };
}

/** Série affichée : 0 si elle est rompue. */
export function visibleStreak(s: ArabicProgress['streak'], today: string): number {
  if (!s.last) return 0;
  return s.last >= addDays(today, s.shields > 0 ? -2 : -1) ? s.count : 0;
}

export interface Answer {
  item: string;
  ok: boolean;
}
export interface Outcome {
  progress: ArabicProgress;
  xp: number;
  stars: number;
  firstTry: number;
  total: number;
  leveledUp: boolean;
}

/** Termine une leçon (`lessonId`) ou le quiz du jour (`null`). `answers` : premières réponses seulement. */
export function finish(p: ArabicProgress, lessonId: string | null, answers: readonly Answer[], today: string): Outcome {
  const total = answers.length;
  const firstTry = answers.filter((a) => a.ok).length;
  const lesson = LESSONS.find((l) => l.id === lessonId);
  const earned = starsFor(firstTry, total);
  /** 0 : défi final non réussi, à retenter. */
  const stars = lesson?.boss && earned < BOSS_MIN_STARS ? 0 : earned;
  const again = lesson ? !!p.stars[lesson.id] : p.daily?.date === today;
  let xp = firstTry * REWARDS.correct + (!stars ? 0 : lesson ? (lesson.boss ? REWARDS.boss : REWARDS.lesson) : REWARDS.daily) + (firstTry === total ? REWARDS.perfect : 0);
  // Refaire une leçon rapporte moitié moins ; refaire le quiz du jour, rien (entraînement libre).
  if (again) xp = lesson ? Math.round(xp * REWARDS.replayFactor) : 0;

  const letters = { ...p.letters };
  for (const a of answers) {
    const s = letters[a.item] ?? { ok: 0, ko: 0 };
    letters[a.item] = a.ok ? { ...s, ok: s.ok + 1 } : { ...s, ko: s.ko + 1 };
  }
  const progress: ArabicProgress = {
    ...p,
    xp: p.xp + xp,
    letters,
    stars: lesson && stars ? { ...p.stars, [lesson.id]: Math.max(p.stars[lesson.id] ?? 0, stars) } : p.stars,
    streak: touchStreak(p.streak, today),
    daily: lesson || again ? p.daily : { date: today, score: firstTry },
  };
  return { progress, xp, stars, firstTry, total, leveledUp: levelOf(progress.xp).level > levelOf(p.xp).level };
}

const int = (v: unknown, max = 1e7) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Relit une sauvegarde en écartant ce qui est abîmé. */
export function sanitizeArabic(raw: unknown): ArabicProgress {
  const out = emptyArabic();
  if (typeof raw !== 'object' || raw === null) return out;
  const r = raw as Partial<ArabicProgress>;
  out.xp = int(r.xp);
  for (const l of LESSONS) if (int(r.stars?.[l.id], 3)) out.stars[l.id] = int(r.stars?.[l.id], 3);
  for (const id of WORLDS.flatMap((w) => itemsOf(w.n))) {
    const s = r.letters?.[id];
    if (s) out.letters[id] = { ok: int(s.ok), ko: int(s.ko) };
  }
  if (r.streak && typeof r.streak.last === 'string' && DATE.test(r.streak.last)) {
    out.streak = { count: int(r.streak.count), best: int(r.streak.best), last: r.streak.last, shields: int(r.streak.shields, MAX_SHIELDS) };
  }
  if (r.daily && typeof r.daily.date === 'string' && DATE.test(r.daily.date)) out.daily = { date: r.daily.date, score: int(r.daily.score) };
  return out;
}
