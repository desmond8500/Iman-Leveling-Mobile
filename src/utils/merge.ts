import type { DayRecord, ProgressData } from '../types';

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Ne garde que des booléens dans une table de cases cochées. */
function cleanFlags(value: unknown): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (!isObject(value)) return out;
  for (const [k, v] of Object.entries(value)) if (typeof v === 'boolean') out[k] = v;
  return out;
}

/** Ne garde que des entiers positifs raisonnables dans une table de compteurs. */
function cleanCounts(value: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isObject(value)) return out;
  for (const [k, v] of Object.entries(value)) {
    if (typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= MAX_COUNT) out[k] = v;
  }
  return out;
}

export const MAX_COUNT = 100000;

/** Remet en forme des données reçues d'un serveur : tout ce qui n'a pas la bonne forme est ignoré. */
export function sanitizeProgress(input: unknown): ProgressData {
  const days: Record<string, DayRecord> = {};
  const raw = isObject(input) && isObject(input.days) ? input.days : {};
  for (const [key, day] of Object.entries(raw)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !isObject(day)) continue;
    const record: DayRecord = { prayers: cleanFlags(day.prayers) };
    if (isObject(day.mosque)) record.mosque = cleanFlags(day.mosque);
    if (isObject(day.sunnah)) record.sunnah = cleanFlags(day.sunnah);
    if (isObject(day.adhkar)) record.adhkar = cleanFlags(day.adhkar);
    if (isObject(day.fasting)) record.fasting = cleanFlags(day.fasting);
    if (isObject(day.counts)) record.counts = cleanCounts(day.counts);
    days[key] = record;
  }
  return { version: 1, days };
}

/** Valeur retenue entre l'appareil et le serveur, d'après la dernière version commune. */
function pick<T>(local: T, remote: T, base: T | undefined, both: (a: T, b: T) => T): T {
  if (base === undefined) return both(local, remote);
  if (local === base) return remote; // changé (ou non) seulement sur le serveur
  if (remote === base) return local; // changé seulement ici
  return both(local, remote);
}

function mergeTable<T>(
  a: Record<string, T> | undefined,
  b: Record<string, T> | undefined,
  /** Table commune ; `undefined` si ce jour n'a jamais été synchronisé. */
  base: Record<string, T> | undefined,
  empty: T,
  both: (a: T, b: T) => T,
): Record<string, T> {
  const out: Record<string, T> = {};
  for (const k of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    out[k] = pick(a?.[k] ?? empty, b?.[k] ?? empty, base && (base[k] ?? empty), both);
  }
  return out;
}

const FLAG_GROUPS = ['mosque', 'sunnah', 'adhkar', 'fasting'] as const;
const or = (a: boolean, b: boolean) => a || b;

function mergeDay(a?: DayRecord, b?: DayRecord, base?: DayRecord): DayRecord {
  // Un jour absent d'un côté n'y a pas été effacé (l'app n'efface jamais un jour) : on garde l'autre.
  const known = a && b ? base : undefined;
  const merged: DayRecord = { prayers: mergeTable(a?.prayers, b?.prayers, known && (known.prayers ?? {}), false, or) };
  for (const g of FLAG_GROUPS) {
    if (a?.[g] || b?.[g]) merged[g] = mergeTable<boolean>(a?.[g], b?.[g], known && (known[g] ?? {}), false, or);
  }
  if (a?.counts || b?.counts) {
    const counts = mergeTable(a?.counts, b?.counts, known && (known.counts ?? {}), 0, Math.max);
    merged.counts = Object.fromEntries(Object.entries(counts).filter(([, n]) => n > 0));
  }
  return merged;
}

/**
 * Fusionne la progression de l'appareil et celle du serveur. `base` est la dernière version commune :
 * grâce à elle, cocher ET décocher se propagent dans les deux sens. Sans elle (première
 * synchronisation), rien n'est perdu : une case cochée d'un côté reste cochée, et le compteur le plus
 * haut est gardé.
 */
export function mergeProgress(local: ProgressData, remote: ProgressData, base?: ProgressData | null): ProgressData {
  const days: Record<string, DayRecord> = {};
  for (const key of new Set([...Object.keys(local.days), ...Object.keys(remote.days)])) {
    days[key] = mergeDay(local.days[key], remote.days[key], base?.days[key]);
  }
  return { version: 1, days };
}

/** Même progression ? L'ordre des clés, les cases décochées et les tables vides ne comptent pas. */
export function sameProgress(a: ProgressData, b: ProgressData): boolean {
  const flat = (p: ProgressData) =>
    Object.entries(p.days)
      .flatMap(([day, groups]) =>
        Object.entries(groups).flatMap(([g, table]) =>
          Object.entries((table ?? {}) as Record<string, boolean | number>).filter(([, v]) => v).map(([k, v]) => `${day}/${g}/${k}=${v}`),
        ),
      )
      .sort()
      .join('\n');
  return flat(a) === flat(b);
}
