<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-title>Iman Leveling</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="iman-content" :fullscreen="true">
      <div class="wrap">
        <PlayerHeader
          :level="store.levelInfo.level"
          :hasanat-into-level="store.levelInfo.hasanatIntoLevel"
          :hasanat-for-next="store.levelInfo.hasanatForNext"
          :total-hasanat="store.totalHasanat"
          :streak="store.streak"
        />

        <WeekStrip
          :today="store.today"
          :selected="store.selectedDate"
          :level-of="levelOf"
          @select="store.selectDate"
          @open-calendar="calendarOpen = true"
        />

        <p v-if="ongoing" class="next-prayer ongoing" :class="{ urgent: ongoing.urgent }">
          <ion-icon :icon="alarmOutline" />
          {{ ongoing.name }} en cours, non faite : il reste <strong>{{ ongoing.left }}</strong>
        </p>
        <p v-if="next" class="next-prayer">
          <ion-icon :icon="timeOutline" />
          Prochaine prière : <strong>{{ next.name }}</strong> à {{ next.at }}
          <span class="in">dans {{ next.in }}</span>
        </p>
        <p v-else-if="!settings.location" class="next-prayer muted">
          <ion-icon :icon="locationOutline" />
          Active ta position dans les Paramètres pour afficher les heures de prière.
        </p>

        <section class="day-card">
          <PrayerMosaic :prayers="store.dayPrayers" :day="store.selectedDate" :current="currentPiece?.id" />
          <div class="day-text">
            <h2>{{ store.isToday ? 'Prières du jour' : capitalize(formatLong(store.selectedDate)) }}</h2>
            <router-link class="hijri-date" :to="`/tabs/months/${hijriMonth}`">{{ hijriText }}</router-link>
            <p v-if="currentPiece">Prochaine pièce : <strong>{{ currentPiece.name }}</strong></p>
            <p v-else-if="store.doneCount === store.dayPrayers.length"><strong>Mosaïque complète</strong></p>
            <p class="summary">
              {{ store.selectedStats.hasanat }} Hasanat · {{ plural(store.selectedStats.sunnah, 'sunna') }} ·
              {{ plural(store.selectedStats.adhkar, 'invocation') }}
            </p>
          </div>
        </section>

        <p v-if="!store.isToday && store.editable" class="readonly-note open">
          <ion-icon :icon="timeOutline" />
          Tu peux encore modifier ce jour jusqu'à Fajr{{ cutoffText ? ` (${cutoffText})` : '' }}.
          <button type="button" class="link" @click="store.selectDate(store.today)">
            Revenir à aujourd'hui
          </button>
        </p>
        <p v-else-if="!store.isToday" class="readonly-note">
          <ion-icon :icon="lockClosedOutline" />
          Consultation seule : seuls aujourd'hui, et hier jusqu'à Fajr, peuvent être modifiés.
          <button type="button" class="link" @click="store.selectDate(store.today)">
            Revenir à aujourd'hui
          </button>
        </p>

        <div class="list">
          <PrayerGroup
            v-for="prayer in store.dayPrayers"
            :key="prayer.id"
            :prayer="prayer"
            :readonly="!store.editable"
            :show-place="store.gender === 'male' && !settings.simpleMode"
            :simple="settings.simpleMode"
            :time="timeOf(prayer.id)"
            :until="untilOf(prayer.id)"
            @toggle-prayer="onTogglePrayer"
            @toggle-place="onTogglePlace"
            @toggle-sunnah="onToggleSunnah"
          />
        </div>

        <FastingCard
          v-if="!settings.simpleMode || fastInfo.ramadan"
          :info="fastInfo"
          :fasted="store.isFasted(store.selectedDate)"
          :disabled="!store.editable"
          @toggle="onToggleFast"
        />

        <p class="tip">
          {{ rulesText }}
        </p>
      </div>

      <ion-toast
        :is-open="toast.open"
        :message="toast.message"
        :duration="1800"
        position="top"
        @didDismiss="toast.open = false"
      />

      <ScrollTopButton slot="fixed" />
    </ion-content>

    <ion-modal :is-open="calendarOpen" @didDismiss="calendarOpen = false">
      <ion-header>
        <ion-toolbar>
          <ion-title>Calendrier</ion-title>
          <ion-buttons slot="end">
            <ion-button @click="calendarOpen = false">Fermer</ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>
      <ion-content class="iman-content">
        <div class="wrap">
          <MonthCalendar
            :today="store.today"
            :selected="store.selectedDate"
            :level-of="levelOf"
            :fasted-of="store.isFasted"
            @select="onPickDate"
          />
        </div>
      </ion-content>
    </ion-modal>
  </ion-page>
</template>

<script setup lang="ts">
import ScrollTopButton from '@/components/ScrollTopButton.vue';
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonPage,
  IonTitle,
  IonToast,
  IonToolbar,
} from '@ionic/vue';
import { alarmOutline, lockClosedOutline, locationOutline, timeOutline } from 'ionicons/icons';
import FastingCard from '@/components/FastingCard.vue';
import MonthCalendar from '@/components/MonthCalendar.vue';
import PlayerHeader from '@/components/PlayerHeader.vue';
import PrayerGroup from '@/components/PrayerGroup.vue';
import PrayerMosaic from '@/components/PrayerMosaic.vue';
import WeekStrip from '@/components/WeekStrip.vue';
import { useProgressStore } from '@/stores/progress';
import { useSettingsStore } from '@/stores/settings';
import type { PrayerId, SunnahId } from '@/types';
import { formatLong, parseKey } from '@/utils/calendar';
import { fastingInfo } from '@/utils/fasting';
import { formatHijri, toHijri } from '@/utils/hijri';
import { computePrayerTimes, currentPrayerWindow, formatTime, nextPrayer, prayerWindows, type PrayerKey } from '@/utils/prayerTimes';
import {
  ALL_PRAYERS_BONUS,
  PRAYER_HOME_HASANAT,
  PRAYER_MOSQUE_HASANAT,
  SUNNAH_HASANAT,
} from '@/utils/hasanat';

const store = useProgressStore();
const settings = useSettingsStore();
const toast = reactive({ open: false, message: '' });
const calendarOpen = ref(false);

const levelOf = (key: string) => store.dayStats(key).level;

const rulesText = computed(() =>
  store.gender === 'male'
    ? `Chaque prière obligatoire rapporte ${PRAYER_MOSQUE_HASANAT} Hasanat à la mosquée et ${PRAYER_HOME_HASANAT} à la maison. Chaque sunna rapporte ${SUNNAH_HASANAT} Hasanat. Les 5 prières accomplies donnent un bonus de ${ALL_PRAYERS_BONUS}.`
    : `Chaque prière obligatoire et chaque sunna rapportent ${SUNNAH_HASANAT} Hasanat. Les 5 prières accomplies donnent un bonus de ${ALL_PRAYERS_BONUS}. Renseigne ton genre dans les Paramètres.`,
);
// --- Heures de prière ---
const now = ref(new Date());
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  now.value = new Date();
  timer = setInterval(() => {
    now.value = new Date();
    store.tick();
  }, 30000);
});
onBeforeUnmount(() => clearInterval(timer));

const calcOptions = computed(() => ({ method: settings.prayerMethod }));

/** Heures du jour affiché (les jours passés aussi, pour retrouver les horaires). */
const dayTimes = computed(() =>
  settings.location ? computePrayerTimes(parseKey(store.selectedDate), settings.location, calcOptions.value) : null,
);
const timeOf = (id: PrayerKey): string | null => {
  const date = dayTimes.value?.[id];
  return date ? formatTime(date) : null;
};

const dayWindows = computed(() =>
  settings.location ? prayerWindows(parseKey(store.selectedDate), settings.location, calcOptions.value) : null,
);
const untilOf = (id: PrayerId): string | null => {
  const w = dayWindows.value?.[id];
  return w ? formatTime(w.end) : null;
};

/** Prière en cours : temps restant avant la fin. */
const ongoing = computed(() => {
  if (!settings.location || !store.isToday) return null;
  const c = currentPrayerWindow(now.value, settings.location, calcOptions.value);
  if (!c) return null;
  const done = store.dayPrayers.find((p) => p.id === c.id)?.done ?? false;
  if (done) return null;
  const minutes = Math.max(1, Math.round((c.window.end.getTime() - now.value.getTime()) / 60000));
  const h = Math.floor(minutes / 60);
  const name = store.dayPrayers.find((p) => p.id === c.id)?.name ?? c.id;
  return { id: c.id, name, left: h > 0 ? `${h} h ${String(minutes % 60).padStart(2, '0')}` : `${minutes} min`, urgent: minutes <= 30 };
});

const next = computed(() => {
  if (!settings.location) return null;
  const n = nextPrayer(now.value, settings.location, calcOptions.value);
  if (!n) return null;
  const minutes = Math.max(1, Math.round((n.time.getTime() - now.value.getTime()) / 60000));
  const h = Math.floor(minutes / 60);
  const name = store.dayPrayers.find((p) => p.id === n.id)?.name ?? n.id;
  return { name, at: formatTime(n.time), in: h > 0 ? `${h} h ${String(minutes % 60).padStart(2, '0')}` : `${minutes} min` };
});

/** Prochaine pièce de la mosaïque : la prière en cours, sinon la première non faite. Rien un jour figé. */
const currentPiece = computed(() => {
  if (!store.editable) return null;
  const missing = store.dayPrayers.filter((p) => !p.done);
  return missing.find((p) => p.id === ongoing.value?.id) ?? missing[0] ?? null;
});
const plural = (n: number, word: string) => `${n}\u00a0${word}${n > 1 ? 's' : ''}`;

const fastInfo = computed(() => fastingInfo(parseKey(store.selectedDate)));

async function onToggleFast() {
  await store.toggleFast();
}

const cutoffText = computed(() => {
  const ms = store.editCutoff;
  return ms === null ? '' : formatTime(new Date(ms));
});

const hijriMonth = computed(() => toHijri(parseKey(store.selectedDate)).month);
const hijriText = computed(() => formatHijri(toHijri(parseKey(store.selectedDate))));
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function onPickDate(key: string) {
  store.selectDate(key);
  calendarOpen.value = false;
}

function notify({ hasanatDelta, leveledUp }: { hasanatDelta: number; leveledUp: boolean }) {
  if (leveledUp) {
    toast.message = `Niveau ${store.levelInfo.level} atteint !`;
  } else if (hasanatDelta > 0) {
    toast.message = `+${hasanatDelta} Hasanat`;
  } else {
    toast.message = `${hasanatDelta} Hasanat`;
  }
  toast.open = true;
}

async function onTogglePrayer(id: PrayerId) {
  notify(await store.togglePrayer(id));
}

async function onTogglePlace(id: PrayerId) {
  notify(await store.togglePlace(id));
}

async function onToggleSunnah(id: SunnahId) {
  notify(await store.toggleSunnah(id));
}
</script>

<style scoped>
.wrap {
  /* Disposition « mobile » sur tous les écrans : une colonne de 560 px maximum, centrée.
     (Les autres pages s'élargissent sur tablette et ordinateur, voir theme/variables.css.) */
  max-width: 560px;
  margin: 0 auto;
  padding: 16px;
}
.next-prayer {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin: 16px 0 0;
  padding: 10px 12px;
  border-radius: 12px;
  background: var(--iman-card);
  font-size: 13px;
}
.next-prayer .in {
  margin-left: auto;
  color: var(--iman-gold);
  font-weight: 700;
}
.next-prayer.ongoing {
  margin-top: 8px;
  border: 1px solid rgba(242, 201, 76, 0.4);
}
.next-prayer.ongoing.urgent {
  border-color: #ff9f43;
  color: #ff9f43;
}
.next-prayer.muted {
  flex-wrap: nowrap;
  color: var(--iman-text-soft);
}
.day-card {
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 16px 0 12px;
  padding: 12px 14px;
  border: 1px solid var(--iman-gold);
  border-radius: 20px;
  background: var(--iman-card);
}
.day-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  font-size: 14px;
  line-height: 1.4;
  color: var(--iman-text-soft);
}
.day-text h2 {
  margin: 0;
  font-size: 19px;
  font-weight: 700;
  color: var(--ion-text-color, #fff);
}
.day-text p {
  margin: 0;
}
.day-text strong {
  color: var(--ion-text-color, #fff);
}
.hijri-date {
  padding: 4px 0;
  color: var(--iman-gold);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.next-prayer ion-icon {
  flex: none;
}
.day-text .summary {
  font-size: 13px;
}
@media (max-width: 359px) {
  .day-card {
    gap: 10px;
    padding: 12px 10px;
  }
}
.readonly-note {
  margin: 0 0 12px;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(242, 201, 76, 0.1);
  font-size: 13px;
  color: var(--iman-gold);
}
.link {
  display: block;
  margin-top: 4px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--iman-emerald);
  font: inherit;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}
.list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.tip {
  margin-top: 20px;
  text-align: center;
  font-size: 13px;
  color: var(--iman-text-soft);
}
</style>
