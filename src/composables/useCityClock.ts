import { computed, onBeforeUnmount, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useGameSettingsStore } from '@/stores/gameSettings';
import { useSettingsStore } from '@/stores/settings';
import {
  BACKGROUND_OF,
  cityState,
  DEFAULT_PRAYER_TIMES,
  hourOf,
  PERIOD_LABELS,
  PRAYER_LABELS,
  type CityPrayerTimes,
} from '@/utils/cityTime';
import { computePrayerTimes } from '@/utils/prayerTimes';

/**
 * L'heure du monde du jeu, mise à jour chaque minute : état de la ville, fond à afficher, horloge.
 * « ?heure=22.5 » dans l'adresse force une heure (pour essayer) ; le réglage « Ville à l'heure
 * réelle » coupé, c'est toujours le grand jour.
 */
export function useCityClock() {
  const route = useRoute();
  const game = useGameSettingsStore();
  const settings = useSettingsStore();

  const now = ref(new Date());
  const timer = window.setInterval(() => (now.value = new Date()), 60_000);
  onBeforeUnmount(() => window.clearInterval(timer));

  const hour = computed(() => {
    const forced = Number.parseFloat(String(route.query.heure ?? ''));
    return Number.isFinite(forced) && forced >= 0 && forced < 24 ? forced : hourOf(now.value);
  });

  /** Heures de prière du jour si l'application connaît la position, sinon des heures moyennes. */
  const prayerHours = computed<CityPrayerTimes>(() => {
    if (!settings.location) return DEFAULT_PRAYER_TIMES;
    const t = computePrayerTimes(now.value, settings.location, { method: settings.prayerMethod });
    const h = (d: Date | null, fallback: number) => (d ? hourOf(d) : fallback);
    const D = DEFAULT_PRAYER_TIMES;
    return {
      fajr: h(t.fajr, D.fajr),
      sunrise: h(t.sunrise, D.sunrise),
      dhuhr: h(t.dhuhr, D.dhuhr),
      asr: h(t.asr, D.asr),
      maghrib: h(t.maghrib, D.maghrib),
      isha: h(t.isha, D.isha),
    };
  });

  const realtime = computed(() => game.data.realtimeWorld);
  const city = computed(() => cityState(realtime.value ? hour.value : 11, prayerHours.value));
  const background = computed(() => BACKGROUND_OF[city.value.period]);

  const clockText = computed(() => {
    const h = hour.value;
    const hh = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;
    if (!realtime.value) return `☀️ ${hh}`;
    const p = city.value.period;
    const icon = p === 'night' || p === 'evening' ? '🌙' : p === 'day' ? '☀️' : '🌅';
    const prayer = city.value.prayer ? ` · Prière de ${PRAYER_LABELS[city.value.prayer]}` : '';
    return `${icon} ${hh} · ${PERIOD_LABELS[p]}${prayer}`;
  });

  return { now, hour, city, background, clockText };
}
