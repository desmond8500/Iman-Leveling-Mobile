<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/months" text="" />
        </ion-buttons>
        <ion-title>{{ month?.name ?? 'Mois' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="iman-content" :fullscreen="true">
      <div v-if="month" class="wrap">
        <section class="card intro">
          <p class="arabic" dir="rtl" lang="ar">{{ month.arabic }}</p>
          <p class="center"><strong>{{ month.n }}{{ month.n === 1 ? 'er' : 'e' }} mois</strong><template v-if="month.sacred"> · Mois sacré</template></p>
          <p v-if="when" class="center when">{{ when }}</p>
          <p>{{ month.intro }}</p>
          <p class="soft">Sens du nom : {{ month.meaning }}</p>
        </section>

        <section v-if="dates.length" class="card">
          <h2>Dates à retenir</h2>
          <div v-for="d in dates" :key="d.day" class="date">
            <span class="day">{{ d.day }}</span>
            <div>
              <h3>{{ d.title }}</h3>
              <p v-if="d.when" class="when">{{ d.when }}</p>
              <p>{{ d.text }}</p>
              <p v-if="d.source" class="source">{{ d.source }}</p>
              <router-link v-if="d.href" :to="d.href" class="link">Voir la page</router-link>
            </div>
          </div>
        </section>

        <section class="card">
          <h2>À faire ce mois-ci</h2>
          <p v-if="!month.acts.length" class="soft">Aucun acte propre à ce mois n’est rapporté. Les pratiques de chaque mois :</p>
          <ul>
            <li v-for="a in acts" :key="a.text">{{ a.text }} <span v-if="a.source" class="source">{{ a.source }}</span></li>
          </ul>
        </section>

        <section v-if="month.caution" class="card caution">
          <h2>Mise au point</h2>
          <p>{{ month.caution.text }}</p>
          <p v-if="month.caution.source" class="source">{{ month.caution.source }}</p>
        </section>

        <section v-if="month.history.length" class="card">
          <h2>Repères historiques</h2>
          <ul>
            <li v-for="h in month.history" :key="h.text">{{ h.text }} <span v-if="h.source" class="source">{{ h.source }}</span></li>
          </ul>
        </section>

        <p class="note">Dates prévues par le calendrier : suis l’annonce de ton pays, la lune peut les décaler d’un jour ou deux.</p>

        <nav class="nav" aria-label="Autres mois">
          <router-link :to="`/tabs/months/${prev.n}`" replace>← {{ prev.name }}</router-link>
          <router-link :to="`/tabs/months/${next.n}`" replace>{{ next.name }} →</router-link>
        </nav>
      </div>
      <div v-else class="wrap">
        <p class="note">Mois introuvable.</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/vue';
import { MONTHLY_ACTS, MONTHS, monthByNumber } from '@/data/months';
import { RAMADAN, toHijri } from '@/utils/hijri';
import { daysUntilLabel, hijriMonthsFrom } from '@/utils/events';

const props = defineProps<{ n: string }>();
const month = computed(() => monthByNumber(props.n));
const now = new Date();
const dateFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const span = computed(() => hijriMonthsFrom(now).find((s) => s.month === month.value?.n));
const when = computed(() => {
  const s = span.value;
  if (!s) return '';
  const today = toHijri(now);
  if (today.month === s.month) return `En cours : jour ${today.day} sur ${s.length} (${s.year})`;
  return `Prochain début : ${dateFormat.format(s.start)} (${daysUntilLabel(now, s.start)})`;
});

const dates = computed(() =>
  (month.value?.dates ?? []).map((d) => {
    const s = span.value?.start;
    if (!s) return { ...d, when: '' };
    const date = new Date(s.getFullYear(), s.getMonth(), s.getDate() + d.day - 1);
    const past = date < new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return { ...d, when: `${dateFormat.format(date)} (${past ? 'passé' : daysUntilLabel(now, date)})` };
  }),
);

// En Ramadan, tout le mois est jeûné : les jeûnes surérogatoires mensuels n'ont pas de sens.
const acts = computed(() => [...(month.value?.acts ?? []), ...(month.value?.n === RAMADAN ? [] : MONTHLY_ACTS)]);
const at = (step: number) => MONTHS[((month.value?.n ?? 1) - 1 + step + 12) % 12];
const prev = computed(() => at(-1));
const next = computed(() => at(1));
</script>

<style scoped>
.wrap {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.card {
  padding: 16px;
  border-radius: 16px;
  background: var(--iman-card);
}
.card p {
  margin: 0 0 8px;
  line-height: 1.5;
}
.intro {
  border: 1px solid rgba(242, 201, 76, 0.25);
}
.caution {
  border-left: 4px solid var(--iman-gold);
}
.center {
  text-align: center;
}
.arabic {
  font-family: 'Amiri', 'Noto Naskh Arabic', 'Traditional Arabic', 'Geeza Pro', serif;
  font-size: 34px;
  text-align: center;
  color: var(--iman-gold);
}
.when {
  color: var(--iman-gold);
  font-size: 13px;
}
.soft {
  color: var(--iman-text-soft);
}
.source {
  font-size: 12px;
  color: var(--iman-gold);
}
h2 {
  margin: 0 0 10px;
  font-size: 16px;
}
h3 {
  margin: 0 0 2px;
  font-size: 15px;
}
.date {
  display: flex;
  gap: 12px;
}
.date + .date {
  margin-top: 8px;
  padding-top: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}
.day {
  flex: none;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: var(--iman-gold);
  color: #06100e;
  font-weight: 800;
}
ul {
  margin: 0;
  padding-left: 18px;
  line-height: 1.5;
}
li {
  margin-bottom: 8px;
}
.link {
  color: var(--iman-emerald);
  font-size: 14px;
}
.note {
  margin: 0;
  color: var(--iman-text-soft);
  font-size: 13px;
}
.nav {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}
.nav a {
  padding: 12px 0;
  color: var(--iman-gold);
  font-size: 14px;
  text-decoration: none;
}
</style>
