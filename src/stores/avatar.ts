import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { loadJson, saveJson } from '@/services/storage';
import { AVATARS, avatarEmoji, DEFAULT_AVATAR, isKnownAvatar, sanitizeAvatar, sanitizePlayerName } from '@/utils/avatar';

const KEY = 'iman.avatar.v1';
const NAME_KEY = 'iman.avatar.name.v1';

/** Personnage choisi pour le parcours et nom du joueur, gardés sur l'appareil. */
export const useAvatarStore = defineStore('avatar', () => {
  const id = ref(DEFAULT_AVATAR);
  const name = ref('');
  /** Vrai une fois qu'un personnage a été choisi (sinon on montre l'écran de sélection). */
  const chosen = ref(false);
  const loaded = ref(false);
  const emoji = computed(() => avatarEmoji(id.value));
  const label = computed(() => AVATARS.find((a) => a.id === id.value)?.label ?? 'Toi');
  /** Nom affiché dans le jeu : celui du joueur, sinon le nom du personnage. */
  const displayName = computed(() => name.value || label.value);

  async function load() {
    const [raw, rawName] = await Promise.all([loadJson<unknown>(KEY, null), loadJson<unknown>(NAME_KEY, '')]);
    id.value = sanitizeAvatar(raw);
    chosen.value = isKnownAvatar(raw);
    name.value = sanitizePlayerName(rawName);
    loaded.value = true;
  }
  function choose(next: string) {
    id.value = sanitizeAvatar(next);
    chosen.value = true;
    void saveJson(KEY, id.value).catch(() => undefined);
  }
  function rename(next: string) {
    name.value = sanitizePlayerName(next);
    void saveJson(NAME_KEY, name.value).catch(() => undefined);
  }
  /** Après une fusion avec le serveur. Un personnage vide n'efface pas le choix fait ici. */
  function importData(next: { avatar: string; name: string }) {
    if (next.avatar && (!chosen.value || next.avatar !== id.value)) choose(next.avatar);
    if (next.name !== name.value) rename(next.name);
  }
  return { importData, id, name, chosen, loaded, emoji, label, displayName, load, choose, rename };
});
