import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { loadJson, saveJson } from '@/services/storage';
import {
  KEPT_DAYS,
  TASBIH_PRESETS,
  addToDay,
  choosePreset,
  doneInRound,
  initialState,
  presetById,
  reset as resetState,
  roundTotal,
  sanitizeDays,
  sanitizeState,
  tap as tapState,
  undo as undoState,
  type TapEvent,
  type TasbihDays,
  type TasbihState,
} from '@/utils/tasbih';
import { addDays, toDateKey } from '@/utils/date';

const KEY = 'iman.tasbih.v1';
const DAYS_KEY = 'iman.tasbih.days.v1';

/** Chapelet : l'état du compteur est gardé sur l'appareil, pour reprendre où on s'était arrêté. */
export const useTasbihStore = defineStore('tasbih', () => {
  const state = ref<TasbihState>(initialState());
  const days = ref<TasbihDays>({});
  const today = ref(toDateKey(new Date()));
  const loaded = ref(false);

  const preset = computed(() => presetById(state.value.preset) ?? TASBIH_PRESETS[0]);
  const step = computed(() => preset.value.steps[state.value.step] ?? preset.value.steps[0]);
  const progress = computed(() => doneInRound(state.value));
  const total = computed(() => roundTotal(preset.value));

  const todayCount = computed(() => days.value[today.value] ?? 0);
  const weekCount = computed(() => {
    const oldest = addDays(today.value, 1 - KEPT_DAYS);
    return Object.entries(days.value).reduce((n, [d, c]) => (d >= oldest && d <= today.value ? n + c : n), 0);
  });

  function record(delta: number) {
    today.value = toDateKey(new Date());
    days.value = addToDay(days.value, today.value, delta, addDays(today.value, 1 - KEPT_DAYS));
    void saveJson(DAYS_KEY, days.value).catch(() => undefined);
  }

  const persist = () => saveJson(KEY, state.value).catch(() => undefined);

  async function load() {
    today.value = toDateKey(new Date());
    if (loaded.value) return;
    days.value = sanitizeDays(await loadJson<unknown>(DAYS_KEY, null));
    state.value = sanitizeState(await loadJson<unknown>(KEY, null));
    loaded.value = true;
  }

  function tap(): TapEvent {
    const result = tapState(state.value);
    if (result.state !== state.value) record(1);
    state.value = result.state;
    void persist();
    return result.event;
  }

  function undo() {
    const previous = undoState(state.value);
    if (previous === state.value) return;
    record(-1);
    state.value = previous;
    void persist();
  }

  function reset() {
    state.value = resetState(state.value);
    void persist();
  }

  function selectPreset(id: string) {
    state.value = choosePreset(state.value, id);
    void persist();
  }

  /** Totaux par jour, après une fusion avec le serveur. Le chapelet en cours reste propre à l'appareil. */
  async function importDays(value: TasbihDays) {
    days.value = value;
    await saveJson(DAYS_KEY, value);
  }

  return { importDays, state, days, todayCount, weekCount, loaded, preset, step, progress, total, load, tap, undo, reset, selectPreset };
});
