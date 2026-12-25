/*
 * Chapelet (tasbih) : logique pure du compteur. Un « modèle » est une suite d'étapes ; chaque étape
 * a un objectif (ou aucun, pour un compteur libre). Atteindre l'objectif passe à l'étape suivante,
 * et finir la dernière étape termine une série.
 */

export interface TasbihPhrase {
  arabic: string;
  translit: string;
  french: string;
}

export interface TasbihStep extends TasbihPhrase {
  /** Nombre de récitations visé ; `null` = compteur libre. */
  target: number | null;
}

export interface TasbihPreset {
  id: string;
  title: string;
  /** Texte sur lequel s'appuie le modèle, s'il y en a un. */
  source?: string;
  /** Mérite rapporté, s'il y en a un. */
  reward?: { text: string; source: string };
  steps: TasbihStep[];
}

const SUBHANALLAH: TasbihPhrase = { arabic: 'سُبْحَانَ اللَّهِ', translit: 'Subhana Llah', french: 'Gloire à Allah' };
const ALHAMDULILLAH: TasbihPhrase = { arabic: 'الْحَمْدُ لِلَّهِ', translit: 'Al-hamdu li-Llah', french: 'Louange à Allah' };
const ALLAHU_AKBAR: TasbihPhrase = { arabic: 'اللَّهُ أَكْبَرُ', translit: 'Allahu akbar', french: 'Allah est le plus grand' };
const LA_ILAHA: TasbihPhrase = { arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ', translit: 'La ilaha illa Llah', french: "Il n'y a de divinité digne d'adoration qu'Allah" };
const ISTIGHFAR: TasbihPhrase = { arabic: 'أَسْتَغْفِرُ اللَّهَ', translit: 'Astaghfiru Llah', french: "Je demande pardon à Allah" };
const SALAWAT: TasbihPhrase = { arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', translit: 'Allahumma salli ʿala Muhammad', french: 'Ô Allah, prie sur Muhammad' };

const TAHLIL: TasbihPhrase = {
  arabic: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
  translit: "La ilaha illa Llahu wahdahu la sharika lah, lahul-mulku wa lahul-hamd, wa huwa ʿala kulli shay'in qadir",
  french: "Il n'y a de divinité qu'Allah, Seul, sans associé. À Lui la royauté, à Lui la louange, et Il est capable de toute chose.",
};

const TASBIH_REWARDS: Record<string, { text: string; source: string }> = {
  "after-prayer": { text: "Celui qui dit ces paroles après chaque prière obligatoire ne sera pas déçu.", source: "Muslim 596" },
  "after-prayer-tahlil": { text: "Qui glorifie Allah 33 fois, Le loue 33 fois et proclame Sa grandeur 33 fois après chaque prière, puis dit « La ilaha illa Llahu wahdahu la sharika lah… » pour compléter la centaine, ses péchés sont pardonnés, fussent-ils comme l'écume de la mer.", source: "Muslim 597" },
  "subhanallah": { text: "Parmi les quatre paroles les plus aimées d'Allah ; avec al-hamdu li-Llah, elle remplit ce qui est entre le ciel et la terre.", source: "Muslim 2137, Muslim 223" },
  "alhamdulillah": { text: "Al-hamdu li-Llah remplit la balance.", source: "Muslim 223" },
  "allahu-akbar": { text: "L'une des quatre paroles les plus aimées d'Allah.", source: "Muslim 2137" },
  "la-ilaha": { text: "Le meilleur dhikr est « La ilaha illa Llah ».", source: "at-Tirmidhi 3383 (hadith jugé bon)" },
  "istighfar": { text: "Allah promet à ceux qui demandent pardon une pluie abondante, des biens et des enfants.", source: "Coran 71:10-12" },
  "salawat": { text: "Celui qui prie une fois sur moi, Allah priera dix fois sur lui.", source: "Muslim 408" },
};

const free = (id: string, title: string, phrase: TasbihPhrase, target: number | null): TasbihPreset => ({
  id,
  title,
  reward: TASBIH_REWARDS[id],
  steps: [{ ...phrase, target }],
});

export const TASBIH_PRESETS: TasbihPreset[] = [
  {
    id: 'after-prayer',
    title: 'Après la prière',
    source: 'Muslim 596 : 33 tasbih, 33 tahmid et 34 takbir',
    reward: TASBIH_REWARDS['after-prayer'],
    steps: [
      { ...SUBHANALLAH, target: 33 },
      { ...ALHAMDULILLAH, target: 33 },
      { ...ALLAHU_AKBAR, target: 34 },
    ],
  },
  {
    id: 'after-prayer-tahlil',
    title: 'Après la prière, avec tahlil',
    source: 'Muslim 597 : 33 tasbih, 33 tahmid, 33 takbir, puis une fois « La ilaha illa Llahu wahdahu… »',
    reward: TASBIH_REWARDS['after-prayer-tahlil'],
    steps: [
      { ...SUBHANALLAH, target: 33 },
      { ...ALHAMDULILLAH, target: 33 },
      { ...ALLAHU_AKBAR, target: 33 },
      { ...TAHLIL, target: 1 },
    ],
  },
  free('subhanallah', 'Subhana Llah', SUBHANALLAH, 33),
  free('alhamdulillah', 'Al-hamdu li-Llah', ALHAMDULILLAH, 33),
  free('allahu-akbar', 'Allahu akbar', ALLAHU_AKBAR, 34),
  free('la-ilaha', 'La ilaha illa Llah', LA_ILAHA, 100),
  free('istighfar', 'Istighfar', ISTIGHFAR, 100),
  free('salawat', 'Salat sur le Prophète ﷺ', SALAWAT, 100),
  free('libre', 'Compteur libre', { arabic: '', translit: 'Compteur libre', french: 'Sans objectif' }, null),
];

export const DEFAULT_PRESET = TASBIH_PRESETS[0].id;
export const MAX_COUNT = 99999;

export const presetById = (id: string): TasbihPreset | undefined => TASBIH_PRESETS.find((p) => p.id === id);

export interface TasbihState {
  preset: string;
  step: number;
  count: number;
  /** Séries entièrement terminées avec ce modèle. */
  rounds: number;
}

export const initialState = (preset: string = DEFAULT_PRESET): TasbihState => ({ preset, step: 0, count: 0, rounds: 0 });

export type TapEvent = 'step' | 'round' | null;

/** Une récitation de plus. L'événement indique si une étape ou une série vient de se terminer. */
export function tap(state: TasbihState): { state: TasbihState; event: TapEvent } {
  const preset = presetById(state.preset);
  if (!preset) return { state, event: null };
  const step = preset.steps[state.step];
  if (!step || state.count >= MAX_COUNT) return { state, event: null };

  const count = state.count + 1;
  if (step.target === null || count < step.target) return { state: { ...state, count }, event: null };

  if (state.step + 1 < preset.steps.length) return { state: { ...state, step: state.step + 1, count: 0 }, event: 'step' };
  return { state: { ...state, step: 0, count: 0, rounds: state.rounds + 1 }, event: 'round' };
}

/** Annule la dernière récitation, même si elle avait terminé une étape ou une série. */
export function undo(state: TasbihState): TasbihState {
  const preset = presetById(state.preset);
  if (!preset) return state;
  if (state.count > 0) return { ...state, count: state.count - 1 };

  if (state.step > 0) {
    const prev = preset.steps[state.step - 1];
    return { ...state, step: state.step - 1, count: Math.max(0, (prev.target ?? 1) - 1) };
  }
  if (state.rounds > 0) {
    const last = preset.steps.length - 1;
    return { ...state, rounds: state.rounds - 1, step: last, count: Math.max(0, (preset.steps[last].target ?? 1) - 1) };
  }
  return state;
}

/** Remet le compteur à zéro (les séries terminées sont aussi remises à zéro). */
export const reset = (state: TasbihState): TasbihState => initialState(state.preset);

/** Change de modèle en repartant de zéro. Un identifiant inconnu est ignoré. */
export function choosePreset(state: TasbihState, id: string): TasbihState {
  return presetById(id) ? initialState(id) : state;
}

/** Total de récitations de la série en cours (étapes terminées + étape en cours). */
export function doneInRound(state: TasbihState): number {
  const preset = presetById(state.preset);
  if (!preset) return 0;
  const before = preset.steps.slice(0, state.step).reduce((sum, s) => sum + (s.target ?? 0), 0);
  return before + state.count;
}

export const roundTotal = (preset: TasbihPreset): number | null =>
  preset.steps.every((s) => s.target !== null) ? preset.steps.reduce((sum, s) => sum + (s.target as number), 0) : null;

/** État relu du stockage : ramené à des valeurs valides. */
export function sanitizeState(value: unknown): TasbihState {
  if (typeof value !== 'object' || value === null) return initialState();
  const v = value as Partial<TasbihState>;
  const preset = typeof v.preset === 'string' ? presetById(v.preset) : undefined;
  if (!preset) return initialState();
  const int = (n: unknown, max: number) => (typeof n === 'number' && Number.isInteger(n) && n >= 0 ? Math.min(n, max) : 0);
  const step = int(v.step, preset.steps.length - 1);
  const target = preset.steps[step].target;
  const count = int(v.count, target === null ? MAX_COUNT : target - 1);
  return { preset: preset.id, step, count, rounds: int(v.rounds, MAX_COUNT) };
}

/** Anneau de perles : nombre de perles et combien sont allumées. Sans objectif, il recommence tous les 33. */
export const FREE_BEADS = 33;
export function beads(count: number, target: number | null): { total: number; lit: number } {
  if (target !== null) return { total: target, lit: Math.min(count, target) };
  return { total: FREE_BEADS, lit: count === 0 ? 0 : ((count - 1) % FREE_BEADS) + 1 };
}

/** Récitations par jour (clé AAAA-MM-JJ), sur les sept derniers jours seulement. */
export type TasbihDays = Record<string, number>;
export const KEPT_DAYS = 7;

export function addToDay(days: TasbihDays, today: string, delta: number, oldest: string): TasbihDays {
  const kept = Object.fromEntries(Object.entries(days).filter(([d]) => d >= oldest && d <= today));
  return { ...kept, [today]: Math.max(0, (kept[today] ?? 0) + delta) };
}

export function sanitizeDays(value: unknown): TasbihDays {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(([d, n]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && typeof n === 'number' && Number.isInteger(n) && n >= 0),
  ) as TasbihDays;
}
