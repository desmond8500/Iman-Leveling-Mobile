import { emptyArabic, MAX_SHIELDS, sanitizeArabic, type ArabicProgress } from '@/game/arabic/progress';
import { addDays } from './date';
import { emptyNames, sanitizeNames, type NamesProgress } from './namesQuiz';
import { addRange, emptyReading, sanitizeReading, type ReadingData } from './readingProgress';
import { KEPT_DAYS, sanitizeDays, type TasbihDays } from './tasbih';

/**
 * Le reste de la progression, synchronisé à côté des jours : lecture du Coran, noms d'Allah, arabe et
 * chapelet. Comme pour les jours, `base` est la dernière version commune à l'appareil et au serveur.
 */
export interface Extras {
  reading: ReadingData;
  names: NamesProgress;
  arabic: ArabicProgress;
  tasbih: { days: TasbihDays };
}
export const emptyExtras = (): Extras => ({ reading: emptyReading(), names: emptyNames(), arabic: emptyArabic(), tasbih: { days: {} } });

/** Ne garde que ce qui est valide : le serveur ne vérifie pas le contenu. */
export function sanitizeExtras(raw: unknown): Extras {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  return {
    reading: sanitizeReading(r.reading),
    names: sanitizeNames(r.names),
    arabic: sanitizeArabic(r.arabic),
    tasbih: { days: sanitizeDays((r.tasbih as { days?: unknown } | undefined)?.days) },
  };
}

/** Valeur changée d'un seul côté : on la garde. Des deux côtés : celle de l'appareil utilisé. */
function pick<T>(local: T, remote: T, base: T | undefined, same = (a: T, b: T) => a === b): T {
  return base !== undefined && same(local, base) ? remote : local;
}

/**
 * Compteur : ce que chaque appareil a ajouté depuis la dernière version commune s'additionne.
 * Sans version commune, on ne sait pas ce qui est déjà compté : on garde le plus grand.
 */
function count(local: number, remote: number, base: number | undefined): number {
  if (local === remote) return local;
  if (base === undefined) return Math.max(local, remote);
  return Math.max(0, local + remote - base);
}

const keysOf = (...tables: Array<object | undefined>) => new Set(tables.flatMap((t) => Object.keys(t ?? {})));
const later = (a = '', b = '') => (a > b ? a : b);

function mergeReading(a: ReadingData, b: ReadingData, base?: ReadingData): ReadingData {
  const months: ReadingData['months'] = {};
  for (const m of keysOf(a.months, b.months)) {
    months[m] = {};
    for (const s of keysOf(a.months[m], b.months[m])) {
      // Un verset lu le reste : on réunit les plages des deux appareils.
      months[m][s] = [...(a.months[m]?.[s] ?? []), ...(b.months[m]?.[s] ?? [])].reduce<ReadingData['months'][string][string]>((r, [from, to]) => addRange(r, from, to), []);
    }
  }
  const place = (x: ReadingData['bookmark'], y: ReadingData['bookmark']) => x?.surah === y?.surah && x?.verse === y?.verse;
  const bookmark = a.bookmark && b.bookmark ? pick(a.bookmark, b.bookmark, base && (base.bookmark ?? undefined), place) : (a.bookmark ?? b.bookmark);
  return { version: 1, bookmark, months };
}

function mergeNames(a: NamesProgress, b: NamesProgress, base?: NamesProgress): NamesProgress {
  const weak: NamesProgress['weak'] = {};
  const seen: NamesProgress['seen'] = {};
  for (const n of keysOf(a.weak, b.weak)) {
    const k = Number(n);
    const level = base ? pick(a.weak[k] ?? 0, b.weak[k] ?? 0, base.weak[k] ?? 0) : Math.max(a.weak[k] ?? 0, b.weak[k] ?? 0);
    if (level) weak[k] = level;
  }
  for (const n of keysOf(a.seen, b.seen)) seen[Number(n)] = later(a.seen[Number(n)], b.seen[Number(n)]);
  // Un nom appris le reste.
  return { placed: [...new Set([...a.placed, ...b.placed])].sort((x, y) => x - y), weak, seen };
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** Séries de deux appareils : bout à bout ou superposées, elles n'en font qu'une. */
export function mergeStreak(a: ArabicProgress['streak'], b: ArabicProgress['streak']): ArabicProgress['streak'] {
  const best = Math.max(a.best, b.best);
  if (!a.last || !b.last) return { ...(a.last ? a : b), best };
  const [old, recent] = a.last <= b.last ? [a, b] : [b, a];
  const start = addDays(recent.last!, 1 - recent.count);
  const joined = start <= addDays(old.last!, 1);
  const total = joined ? Math.max(recent.count, old.count + daysBetween(old.last!, recent.last!)) : recent.count;
  return {
    count: total,
    best: Math.max(best, total),
    last: recent.last,
    shields: Math.min(MAX_SHIELDS, old.last === recent.last ? Math.max(a.shields, b.shields) : recent.shields),
  };
}

function mergeArabic(a: ArabicProgress, b: ArabicProgress, base?: ArabicProgress): ArabicProgress {
  const stars: ArabicProgress['stars'] = {};
  for (const id of keysOf(a.stars, b.stars)) stars[id] = Math.max(a.stars[id] ?? 0, b.stars[id] ?? 0);
  const letters: ArabicProgress['letters'] = {};
  for (const id of keysOf(a.letters, b.letters)) {
    const of = (p: ArabicProgress) => p.letters[id] ?? { ok: 0, ko: 0 };
    letters[id] = { ok: count(of(a).ok, of(b).ok, base && of(base).ok), ko: count(of(a).ko, of(b).ko, base && of(base).ko) };
  }
  const daily = !a.daily || !b.daily ? (a.daily ?? b.daily) : a.daily.date === b.daily.date ? (a.daily.score >= b.daily.score ? a.daily : b.daily) : a.daily.date > b.daily.date ? a.daily : b.daily;
  return { version: 1, xp: count(a.xp, b.xp, base?.xp), stars, letters, streak: mergeStreak(a.streak, b.streak), daily };
}

function mergeTasbih(a: TasbihDays, b: TasbihDays, base: TasbihDays | undefined, today: string): TasbihDays {
  const out: TasbihDays = {};
  // Seuls les derniers jours sont gardés : un jour ancien absent n'est pas un jour remis à zéro.
  const oldest = addDays(today, 1 - KEPT_DAYS);
  for (const d of keysOf(a, b)) {
    if (d < oldest) continue;
    const n = count(a[d] ?? 0, b[d] ?? 0, base && (base[d] ?? 0));
    if (n) out[d] = n;
  }
  return out;
}

export function mergeExtras(local: Extras, remote: Extras, base: Extras | null, today: string): Extras {
  // Déjà identiques : rien à additionner (envoi réussi dont la réponse s'est perdue).
  if (sameExtras(local, remote)) return local;
  const b = base ?? undefined;
  return {
    reading: mergeReading(local.reading, remote.reading, b?.reading),
    names: mergeNames(local.names, remote.names, b?.names),
    arabic: mergeArabic(local.arabic, remote.arabic, b?.arabic),
    tasbih: { days: mergeTasbih(local.tasbih.days, remote.tasbih.days, b?.tasbih.days, today) },
  };
}

/** Texte stable : l'ordre des clés, celui des noms posés et les jours à zéro ne comptent pas. */
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(Object.entries(value).sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, v]) => [k, canonical(v)]));
}
const stable = (e: Extras) =>
  JSON.stringify(
    canonical({
      ...e,
      names: { ...e.names, placed: [...e.names.placed].sort((x, y) => x - y) },
      tasbih: { days: Object.fromEntries(Object.entries(e.tasbih.days).filter(([, n]) => n > 0)) },
    }),
  );
export const sameExtras = (a: Extras, b: Extras): boolean => stable(a) === stable(b);
