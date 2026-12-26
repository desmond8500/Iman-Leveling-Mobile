import { emptyArabic, MAX_SHIELDS, sanitizeArabic, type ArabicProgress } from '@/game/arabic/progress';
import { RPG_PLACES } from '@/data/rpg';
import type { HadeethSummary } from '@/services/hadeeth';
import { isKnownAvatar, sanitizePlayerName } from './avatar';
import { addDays } from './date';
import { emptyNames, sanitizeNames, type NamesProgress } from './namesQuiz';
import { addRange, emptyReading, sanitizeReading, type ReadingData } from './readingProgress';
import { KEPT_DAYS, sanitizeDays, type TasbihDays } from './tasbih';

/**
 * Le reste de la progression, synchronisé à côté des jours : lecture du Coran, noms d'Allah, arabe,
 * chapelet, Parcours et hadiths favoris. Comme pour les jours, `base` est la dernière version commune à l'appareil et au serveur.
 */
export interface Extras {
  reading: ReadingData;
  names: NamesProgress;
  arabic: ArabicProgress;
  tasbih: { days: TasbihDays };
  rpg: RpgSync;
  /** Numéro et titre seulement : le texte est relu à la source par chaque appareil. */
  hadith: { favorites: HadeethSummary[] };
}

/** Parcours : rencontres réussies, erreurs, personnage choisi (« » si aucun) et nom du joueur. */
export interface RpgSync {
  cleared: string[];
  mistakes: Record<string, number>;
  avatar: string;
  name: string;
}

export const emptyExtras = (): Extras => ({ reading: emptyReading(), names: emptyNames(), arabic: emptyArabic(), tasbih: { days: {} }, rpg: { cleared: [], mistakes: {}, avatar: '', name: '' }, hadith: { favorites: [] } });

const KNOWN = new Set(RPG_PLACES.flatMap((p) => p.encounters.map((e) => e.id)));
const isId = (v: unknown): v is string => typeof v === 'string' && /^[\w:.-]{1,64}$/.test(v);
const table = (v: unknown) => (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;

/** Les rencontres d'une version plus récente de l'app sont gardées, même inconnues ici. */
function sanitizeRpg(raw: unknown): RpgSync {
  const r = table(raw);
  return {
    cleared: Array.isArray(r.cleared) ? [...new Set(r.cleared.filter(isId))] : [],
    mistakes: Object.fromEntries(Object.entries(table(r.mistakes)).filter(([id, n]) => isId(id) && Number.isInteger(n) && (n as number) > 0 && (n as number) <= 999)) as Record<string, number>,
    avatar: isKnownAvatar(r.avatar) ? (r.avatar as string) : '',
    name: sanitizePlayerName(r.name),
  };
}

function sanitizeFavorites(raw: unknown): HadeethSummary[] {
  const list = table(raw).favorites;
  if (!Array.isArray(list)) return [];
  const ok = (list as unknown[]).map(table).filter((h) => typeof h.id === 'string' && /^\d{1,12}$/.test(h.id) && typeof h.title === 'string');
  return [...new Map(ok.map((h) => [h.id as string, { id: h.id as string, title: (h.title as string).slice(0, 400) }])).values()];
}

/** Ne garde que ce qui est valide : le serveur ne vérifie pas le contenu. */
export function sanitizeExtras(raw: unknown): Extras {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  return {
    reading: sanitizeReading(r.reading),
    names: sanitizeNames(r.names),
    arabic: sanitizeArabic(r.arabic),
    tasbih: { days: sanitizeDays((r.tasbih as { days?: unknown } | undefined)?.days) },
    rpg: sanitizeRpg(r.rpg),
    hadith: { favorites: sanitizeFavorites(r.hadith) },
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

/**
 * Liste dont on peut aussi retirer des éléments (favori enlevé, Parcours recommencé). Présent d'un seul
 * côté : c'est un ajout s'il n'était pas dans la version commune, un retrait sinon.
 */
function mergeList(local: string[], remote: string[], base: string[] = [], foreign: (id: string) => boolean = () => false): string[] {
  const [l, r, b] = [new Set(local), new Set(remote), new Set(base)];
  return [...local.filter((id) => r.has(id) || !b.has(id)), ...remote.filter((id) => !l.has(id) && (!b.has(id) || foreign(id)))];
}

function mergeRpg(a: RpgSync, b: RpgSync, base?: RpgSync): RpgSync {
  // Une rencontre absente ici parce que cette version de l'app ne la connaît pas n'a pas été retirée.
  const foreign = (id: string) => !KNOWN.has(id);
  const mistakes: RpgSync['mistakes'] = {};
  for (const id of keysOf(a.mistakes, b.mistakes)) {
    const n = foreign(id) ? Math.max(a.mistakes[id] ?? 0, b.mistakes[id] ?? 0) : count(a.mistakes[id] ?? 0, b.mistakes[id] ?? 0, base && (base.mistakes[id] ?? 0));
    if (n) mistakes[id] = Math.min(n, 999);
  }
  return {
    cleared: mergeList(a.cleared, b.cleared, base?.cleared, foreign),
    mistakes,
    avatar: a.avatar && b.avatar ? pick(a.avatar, b.avatar, base?.avatar) : a.avatar || b.avatar,
    name: base ? pick(a.name, b.name, base.name) : a.name || b.name,
  };
}

function mergeFavorites(a: HadeethSummary[], b: HadeethSummary[], base?: HadeethSummary[]): HadeethSummary[] {
  const all = new Map([...b, ...a].map((h) => [h.id, h]));
  const ids = (list: HadeethSummary[] = []) => list.map((h) => h.id);
  return mergeList(ids(a), ids(b), ids(base)).map((id) => all.get(id)!);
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
    rpg: mergeRpg(local.rpg, remote.rpg, b?.rpg),
    hadith: { favorites: mergeFavorites(local.hadith.favorites, remote.hadith.favorites, b?.hadith.favorites) },
  };
}

/** Texte stable : l'ordre des clés et des listes, les jours à zéro et les titres ne comptent pas. */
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
      rpg: { ...e.rpg, cleared: [...e.rpg.cleared].sort() },
      hadith: e.hadith.favorites.map((h) => h.id).sort(),
    }),
  );
export const sameExtras = (a: Extras, b: Extras): boolean => stable(a) === stable(b);
