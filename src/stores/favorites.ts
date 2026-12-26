import { ref } from 'vue';
import { defineStore } from 'pinia';
import { loadFavorites, loadHadeeth, saveFavorites, toggleFavorite, type Hadeeth, type HadeethSummary } from '@/services/hadeeth';

/**
 * Hadiths favoris. Seuls le numéro et le titre passent par le compte : le texte complet est relu depuis
 * HadeethEnc.com (ou l'appareil) par chaque téléphone. Un favori sans texte attend ce chargement.
 */
export const useFavoritesStore = defineStore('favorites', () => {
  const list = ref<Hadeeth[]>([]);
  const loaded = ref(false);

  async function load() {
    if (loaded.value) return;
    list.value = await loadFavorites();
    loaded.value = true;
  }

  const has = (id: string) => list.value.some((h) => h.id === id);

  async function toggle(hadeeth: Hadeeth) {
    list.value = await toggleFavorite(hadeeth);
  }

  let hydrating = false;
  /** Charge les textes manquants. Sans connexion, ils attendent la prochaine fois. */
  async function hydrate(): Promise<void> {
    if (hydrating) return;
    hydrating = true;
    try {
      for (const { id } of list.value.filter((h) => !h.text)) {
        const full = await loadHadeeth(id).catch(() => null);
        if (!full) continue;
        // La liste a pu changer pendant le chargement.
        list.value = list.value.map((h) => (h.id === id && !h.text ? full : h));
        await saveFavorites(list.value);
      }
    } finally {
      hydrating = false;
    }
  }

  /** Après une fusion avec le serveur. */
  async function importData(items: HadeethSummary[]) {
    const known = new Map(list.value.map((h) => [h.id, h]));
    list.value = items.map(({ id, title }) => known.get(id) ?? { id, title, text: '', explanation: '', hints: [], attribution: '', grade: '' });
    await saveFavorites(list.value);
    void hydrate();
  }

  return { list, loaded, load, has, toggle, hydrate, importData };
});
