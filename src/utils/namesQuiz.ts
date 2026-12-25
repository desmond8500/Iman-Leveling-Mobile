import { NAMES, nameByNumber, type AllahName } from '@/data/names';
import { shuffle } from '@/game/arabic/quiz';

/** Apprentissage des 99 noms : 11 mosaïques de 9 noms, dans l'ordre de la liste. */
export const PER_MOSAIC = 9;
export const MOSAICS = NAMES.length / PER_MOSAIC;
export const REVIEW_SIZE = 10;

export const mosaicNames = (mosaic: number): AllahName[] => NAMES.slice((mosaic - 1) * PER_MOSAIC, mosaic * PER_MOSAIC);

export interface NamesProgress {
  /** Noms posés dans leur mosaïque. */
  placed: number[];
  /** Noms à revoir en priorité : +1 par erreur, −1 par bonne réponse. */
  weak: Record<number, number>;
  /** Dernier jour où le nom a été demandé (AAAA-MM-JJ). */
  seen: Record<number, string>;
}
export const emptyNames = (): NamesProgress => ({ placed: [], weak: {}, seen: {} });

const MAX_WEAK = 5;

export function sanitizeNames(raw: unknown): NamesProgress {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof NamesProgress, unknown>>;
  const valid = (n: number) => !!nameByNumber(n);
  const entries = (v: unknown) => (v && typeof v === 'object' ? Object.entries(v) : []).filter(([n]) => valid(Number(n)));
  return {
    placed: Array.isArray(r.placed) ? [...new Set(r.placed.filter((n): n is number => Number.isInteger(n) && valid(n)))] : [],
    weak: Object.fromEntries(entries(r.weak).filter(([, c]) => Number.isInteger(c) && c > 0 && c <= MAX_WEAK)),
    seen: Object.fromEntries(entries(r.seen).filter(([, d]) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))),
  };
}

export const isPlaced = (p: NamesProgress, n: number) => p.placed.includes(n);
export const mosaicDone = (p: NamesProgress, mosaic: number) => mosaicNames(mosaic).every((x) => isPlaced(p, x.n));
/** Une mosaïque s'ouvre quand la précédente est complète. */
export const mosaicOpen = (p: NamesProgress, mosaic: number) => mosaic === 1 || (mosaic <= MOSAICS && mosaicDone(p, mosaic - 1));
/** Mosaïque en cours, ou `null` quand les 99 noms sont posés. */
export function currentMosaic(p: NamesProgress): number | null {
  for (let m = 1; m <= MOSAICS; m++) if (!mosaicDone(p, m)) return m;
  return null;
}

/** Enregistre une réponse. En apprentissage (`place`), une bonne réponse pose la pièce ; rien n'est jamais retiré. */
export function answerName(p: NamesProgress, n: number, ok: boolean, today: string, place: boolean): NamesProgress {
  const weak = { ...p.weak };
  const level = Math.max(0, Math.min(MAX_WEAK, (weak[n] ?? 0) + (ok ? -1 : 1)));
  if (level) weak[n] = level;
  else delete weak[n];
  return {
    placed: ok && place && !isPlaced(p, n) ? [...p.placed, n] : p.placed,
    weak,
    seen: { ...p.seen, [n]: today },
  };
}

/** Révision : d'abord les noms ratés, puis ceux qu'on n'a pas vus depuis le plus longtemps. */
export function pickReview(p: NamesProgress, rng: () => number, size = REVIEW_SIZE): number[] {
  return shuffle(p.placed, rng)
    .sort((a, b) => (p.weak[b] ?? 0) - (p.weak[a] ?? 0) || (p.seen[a] ?? '').localeCompare(p.seen[b] ?? ''))
    .slice(0, size);
}

/*
 * Noms dont les sens en français sont voisins : ils ne sont jamais proposés ensemble,
 * sinon deux réponses pourraient paraître justes.
 */
const NEAR: number[][] = [
  [1, 2, 30, 42, 47, 79, 83], // miséricorde, bonté
  [14, 34, 80, 82], // pardon
  [8, 9, 10, 15, 24, 53, 54, 69, 70], // puissance
  [10, 33, 36, 37, 41, 45, 48, 56, 65, 78, 85], // grandeur, gloire
  [3, 15, 77, 84, 85], // royauté
  [5, 6, 7, 38, 40, 43, 52, 55], // protection
  [11, 12, 13, 58, 60, 95], // création
  [16, 17, 39, 42, 79, 85, 88, 89, 92], // dons, subsistance
  [28, 29, 81, 86], // justice
  [7, 19, 26, 27, 31, 43, 50, 57], // connaissance
  [66, 67, 73], // unicité
  [93, 94, 98], // guidée
  [49, 59, 60, 87], // résurrection
  [40, 63, 64, 68, 88, 96], // Se suffire à Lui-même
  [32, 99], // patience
  [62, 63, 74, 96, 97], // permanence
  [20, 22, 25, 72, 90, 91], // retenir, abaisser
  [18, 21, 23, 24, 36, 71, 78], // ouvrir, élever
  [26, 44], // entendre, exaucer
];
export const isNear = (a: number, b: number) => a === b || NEAR.some((g) => g.includes(a) && g.includes(b));

/** `sens` : du nom vers le sens ; `nom` : du sens vers le nom ; `lecture` : de l'arabe vers la transcription. */
export type NameQuestionKind = 'sens' | 'nom' | 'lecture';
export interface NameQuestion {
  kind: NameQuestionKind;
  n: number;
  choices: number[];
}

/** Trois autres noms, pris d'abord dans la même mosaïque, aux sens bien distincts les uns des autres. */
export function makeNameQuestion(n: number, kind: NameQuestionKind, rng: () => number): NameQuestion {
  const mosaic = Math.ceil(n / PER_MOSAIC);
  const same = shuffle(mosaicNames(mosaic), rng);
  const others = shuffle(NAMES.filter((x) => Math.ceil(x.n / PER_MOSAIC) !== mosaic), rng);
  const choices = [n];
  for (const x of [...same, ...others]) {
    if (choices.length === 4) break;
    if (choices.every((c) => !isNear(c, x.n))) choices.push(x.n);
  }
  return { kind, n, choices: shuffle(choices, rng) };
}

/** Une question par nom, dans le désordre ; les genres alternent. */
export function buildNamesQuiz(list: number[], rng: () => number, kinds: NameQuestionKind[] = ['sens', 'nom']): NameQuestion[] {
  return shuffle(list, rng).map((n, i) => makeNameQuestion(n, kinds[i % kinds.length], rng));
}
