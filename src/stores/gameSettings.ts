import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { loadJson, saveJson } from '@/services/storage';
import { animationsOff, defaultGameSettings, normalizeGameSettings, TEXT_SPEEDS, WALK_FACTORS, type GameSettings } from '@/utils/gameSettings';

const KEY = 'iman.game.settings.v1';

const systemReduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Réglages du jeu du Parcours, gardés sur l'appareil et appliqués tout de suite. */
export const useGameSettingsStore = defineStore('gameSettings', () => {
  const data = ref<GameSettings>(defaultGameSettings());
  const loaded = ref(false);

  const reducedMotion = computed(() => animationsOff(data.value.animations, systemReduced()));
  const textSpeed = computed(() => TEXT_SPEEDS[data.value.textSpeed]);
  const walkFactor = computed(() => WALK_FACTORS[data.value.walkSpeed]);

  /** Applique ce qui touche la page : classe d'animations, plein écran (web). */
  function apply() {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('game-still', data.value.animations === 'off');
    document.documentElement.classList.toggle('game-animate', data.value.animations === 'on');
    const doc = document as Document & { fullscreenElement?: Element | null };
    try {
      if (data.value.display === 'fullscreen' && !doc.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => undefined);
      if (data.value.display === 'window' && doc.fullscreenElement) void document.exitFullscreen?.().catch(() => undefined);
    } catch {
      /* plein écran indisponible */
    }
  }

  async function load() {
    data.value = normalizeGameSettings(await loadJson<unknown>(KEY, null));
    loaded.value = true;
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('game-still', data.value.animations === 'off');
      document.documentElement.classList.toggle('game-animate', data.value.animations === 'on');
    }
  }

  async function save(next: GameSettings) {
    data.value = normalizeGameSettings(next);
    apply();
    await saveJson(KEY, data.value).catch(() => undefined);
  }

  return { data, loaded, reducedMotion, textSpeed, walkFactor, load, save, apply };
});
