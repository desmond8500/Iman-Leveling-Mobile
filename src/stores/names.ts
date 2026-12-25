import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { loadJson, saveJson } from '@/services/storage';
import { toDateKey } from '@/utils/date';
import { answerName, currentMosaic, emptyNames, sanitizeNames, type NamesProgress } from '@/utils/namesQuiz';

const KEY = 'iman.names.v1';

/** Apprentissage des 99 noms, gardé sur l'appareil. Ni points ni série : seulement les noms appris. */
export const useNamesStore = defineStore('names', () => {
  const data = ref<NamesProgress>(emptyNames());
  const loaded = ref(false);

  const count = computed(() => data.value.placed.length);
  const current = computed(() => currentMosaic(data.value));

  async function load() {
    if (loaded.value) return;
    data.value = sanitizeNames(await loadJson<unknown>(KEY, null));
    loaded.value = true;
  }

  /** Chaque réponse est enregistrée aussitôt : on peut s'arrêter en route sans rien perdre. */
  function answer(n: number, ok: boolean, place: boolean) {
    data.value = answerName(data.value, n, ok, toDateKey(new Date()), place);
    void saveJson(KEY, data.value).catch(() => undefined);
  }

  /** Après une fusion avec le serveur. */
  async function importData(value: NamesProgress) {
    data.value = value;
    await saveJson(KEY, value);
  }

  return { data, loaded, count, current, load, answer, importData };
});
