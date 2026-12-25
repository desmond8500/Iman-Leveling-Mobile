import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { currentLesson, emptyArabic, finish, knownItems, levelOf, sanitizeArabic, visibleStreak, type Answer, type ArabicProgress } from '@/game/arabic/progress';
import { loadJson, saveJson } from '@/services/storage';
import { toDateKey } from '@/utils/date';

const KEY = 'iman.arabic.v1';

/** Progression en arabe, gardée sur l'appareil. */
export const useArabicStore = defineStore('arabic', () => {
  const data = ref<ArabicProgress>(emptyArabic());
  const loaded = ref(false);
  const today = ref(toDateKey(new Date()));

  const level = computed(() => levelOf(data.value.xp));
  const streak = computed(() => visibleStreak(data.value.streak, today.value));
  const known = computed(() => knownItems(data.value));
  const current = computed(() => currentLesson(data.value));
  const dailyDone = computed(() => data.value.daily?.date === today.value);

  async function load() {
    today.value = toDateKey(new Date());
    if (loaded.value) return;
    data.value = sanitizeArabic(await loadJson<unknown>(KEY, null));
    loaded.value = true;
  }

  async function complete(lessonId: string | null, answers: Answer[]) {
    today.value = toDateKey(new Date());
    const outcome = finish(data.value, lessonId, answers, today.value);
    data.value = outcome.progress;
    await saveJson(KEY, data.value).catch(() => undefined);
    return outcome;
  }

  /** Après une fusion avec le serveur. */
  async function importData(value: ArabicProgress) {
    data.value = value;
    await saveJson(KEY, value);
  }

  return { data, loaded, today, level, streak, known, current, dailyDone, load, complete, importData };
});
