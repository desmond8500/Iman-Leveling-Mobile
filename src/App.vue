<template>
  <ion-app>
    <ion-router-outlet />
    <SplashScreen />
  </ion-app>
</template>

<script setup lang="ts">
import { useGameSettingsStore } from '@/stores/gameSettings';
import { onMounted, onUnmounted, watch } from 'vue';
import { IonApp, IonRouterOutlet } from '@ionic/vue';
import SplashScreen from '@/components/SplashScreen.vue';
import { useProgressStore } from '@/stores/progress';
import { useReadingStore } from '@/stores/reading';
import { useArabicStore } from '@/stores/arabic';
import { useAvatarStore } from '@/stores/avatar';
import { useFavoritesStore } from '@/stores/favorites';
import { useRpgStore } from '@/stores/rpg';
import { useNamesStore } from '@/stores/names';
import { useTasbihStore } from '@/stores/tasbih';
import { useSettingsStore } from '@/stores/settings';
import { editCutoff } from '@/utils/editWindow';
import { rescheduleNotifications } from '@/services/notifications';
import { checkForUpdate, confirmUpdate, loadUpdateSettings } from '@/services/updates';
import { applyTheme, resolveTheme } from '@/utils/theme';
import { pushWidgetSnapshot, takeWidgetActions, widgetsSupported } from '@/services/widgetBridge';
import { buildWidgetSnapshot } from '@/utils/widgetSnapshot';
import { dailyHadeeth, savedDailyHadeeth } from '@/services/hadeeth';
import { toDateKey } from '@/utils/date';

const store = useProgressStore();
const settings = useSettingsStore();
const gameSettings = useGameSettingsStore();
const reading = useReadingStore();

// Le thème dépend du réglage et du jour (bleu le vendredi en mode auto).
const refreshTheme = () => applyTheme(resolveTheme(settings.theme, new Date()));
watch(() => settings.theme, refreshTheme);

// La veille reste modifiable jusqu'à Fajr : on recalcule cette heure quand la position, la
// méthode ou le jour changent.
function refreshEditWindow() {
  const now = new Date();
  store.setEditCutoff(editCutoff(now, settings.location, { method: settings.prayerMethod }).getTime());
  store.tick();
}
watch(() => [settings.location, settings.prayerMethod, store.today], refreshEditWindow, { deep: true });

// Les rappels sont reprogrammés quand la position, la méthode ou les réglages changent,
// et à chaque retour au premier plan (pour couvrir les jours suivants).
async function refreshNotifications() {
  if (!settings.loaded) return;
  try {
    await rescheduleNotifications(settings.location, { method: settings.prayerMethod }, settings.notifications);
  } catch {
    // Les notifications sont un confort : une erreur ne doit pas bloquer l'application.
  }
}
watch(
  () => [settings.location, settings.prayerMethod, settings.notifications],
  () => void refreshNotifications(),
  { deep: true },
);

// Widgets Android : on applique d'abord ce qui a été validé depuis un widget, puis on leur renvoie
// l'état à jour. Une erreur ne doit jamais bloquer l'application.
let hadithTriedFor = '';
async function syncWidgets() {
  if (!widgetsSupported() || !store.loaded || !settings.loaded) return;
  try {
    await store.applyWidgetActions(await takeWidgetActions());
    const dayKey = toDateKey(new Date());
    const hadith = await savedDailyHadeeth(dayKey);
    // Hadith du jour : un seul essai de chargement par jour, puis on redonne l'état aux widgets.
    if (!hadith && hadithTriedFor !== dayKey) {
      hadithTriedFor = dayKey;
      void dailyHadeeth(dayKey).then(() => syncWidgets(), () => undefined);
    }
    await pushWidgetSnapshot(
      buildWidgetSnapshot({
        now: new Date(),
        days: store.days,
        location: settings.location,
        options: { method: settings.prayerMethod },
        ramadanStart: settings.ramadanStart,
        hadith,
      }),
    );
  } catch {
    // Les widgets sont un confort.
  }
}
watch(
  () => [store.days, settings.location, settings.prayerMethod, settings.ramadanStart],
  () => void syncWidgets(),
  { deep: true },
);

// Compte lié : chaque changement est envoyé après une courte pause, et ceux des autres appareils sont
// récupérés au retour au premier plan, au retour du réseau, puis chaque minute tant que l'app est visible.
const SYNC_DELAY = 1500;
const SYNC_EVERY = 60_000;
watch(
  () => store.days,
  () => {
    if (settings.loaded) settings.requestSync(SYNC_DELAY);
  },
);
// Coran, noms, arabe, chapelet, Parcours et favoris : même règle, une fois leurs données chargées.
const names = useNamesStore();
const arabic = useArabicStore();
const tasbih = useTasbihStore();
const rpg = useRpgStore();
const avatar = useAvatarStore();
const favorites = useFavoritesStore();
watch(
  () => [reading.data, names.data, arabic.data, tasbih.days, rpg.progress, avatar.id, avatar.name, avatar.chosen, favorites.list],
  () => {
    if (settings.loaded) settings.requestSync(SYNC_DELAY);
  },
);
const onOnline = () => settings.requestSync();
let syncTimer: ReturnType<typeof setInterval> | undefined;

// Si l'app reste ouverte au-delà de minuit, on repart sur la nouvelle journée.
function onVisible() {
  if (document.visibilityState === 'visible') {
    store.refreshToday();
    refreshTheme();
    refreshEditWindow();
    void refreshNotifications();
    void syncWidgets();
    settings.requestSync();
    void checkForUpdate();
  }
}

// Les données sont chargées ici : tous les onglets en ont besoin.
onMounted(async () => {
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onOnline);
  syncTimer = setInterval(() => {
    if (document.visibilityState === 'visible') settings.requestSync();
  }, SYNC_EVERY);
  await Promise.all([store.load(), settings.load(), reading.load(), gameSettings.load()]);
  refreshTheme();
  refreshEditWindow();
  void refreshNotifications();
  void syncWidgets();
  // Compte lié : on resynchronise au lancement (sans bloquer l'affichage, erreurs gérées par le store).
  settings.requestSync();
  // L'app est affichée et ses données sont lues : la version en service fonctionne.
  await confirmUpdate();
  await loadUpdateSettings();
  void checkForUpdate();
});

onUnmounted(() => {
  document.removeEventListener('visibilitychange', onVisible);
  window.removeEventListener('online', onOnline);
  clearInterval(syncTimer);
});
</script>
