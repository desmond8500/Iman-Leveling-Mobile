<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/more" text="" />
        </ion-buttons>
        <ion-title>Mois de l’islam</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="iman-content" :fullscreen="true">
      <div class="wrap">
        <section class="card intro">
          <p class="today">Aujourd’hui : {{ formatHijri(today) }}</p>
          <p>{{ MONTHS_INTRO.text }}</p>
          <p class="source">{{ MONTHS_INTRO.source }}</p>
        </section>

        <ul class="menu">
          <li v-for="m in rows" :key="m.n">
            <router-link :to="`/tabs/months/${m.n}`" class="item" :class="{ current: m.current }" :aria-current="m.current ? 'date' : undefined">
              <span class="num">{{ m.n }}</span>
              <span class="text">
                <strong>{{ m.name }}</strong>
                <small>{{ m.subtitle }}</small>
                <small class="when">{{ m.when }}</small>
                <span v-if="m.current || m.sacred" class="tags">
                  <span v-if="m.current" class="tag now">En cours</span>
                  <span v-if="m.sacred" class="tag">Mois sacré</span>
                </span>
              </span>
              <span class="arabic" dir="rtl" lang="ar">{{ m.arabic }}</span>
            </router-link>
          </li>
        </ul>

        <section class="card">
          <h2>Chaque mois</h2>
          <ul class="facts">
            <li v-for="a in MONTHLY_ACTS" :key="a.text">{{ a.text }} <span class="source">{{ a.source }}</span></li>
          </ul>
        </section>
        <p class="note">Dates calculées selon le calendrier d’Oumm al-Qora : l’observation de la lune peut les décaler d’un jour ou deux selon le pays.</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar, onIonViewWillEnter } from '@ionic/vue';
import { MONTHLY_ACTS, MONTHS, MONTHS_INTRO } from '@/data/months';
import { hijriMonthsFrom } from '@/utils/events';
import { formatHijri, toHijri } from '@/utils/hijri';

const now = ref(new Date());
onIonViewWillEnter(() => (now.value = new Date()));

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const today = computed(() => toHijri(now.value));
const rows = computed(() => {
  const starts = hijriMonthsFrom(now.value);
  return MONTHS.map((m) => {
    const s = starts.find((x) => x.month === m.n);
    const current = today.value.month === m.n;
    return { ...m, current, when: s ? `${current ? 'Depuis le' : 'Début :'} ${dateFormat.format(s.start).replace(/^1 /, '1er ')}` : '' };
  });
});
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
.today {
  font-weight: 700;
  color: var(--iman-gold);
}
h2 {
  margin: 0 0 8px;
  font-size: 16px;
}
.menu {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  gap: 10px;
}
.item {
  box-sizing: border-box;
  height: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid transparent;
  border-radius: 16px;
  background: var(--iman-card);
  color: inherit;
  text-decoration: none;
}
.item.current {
  border-color: var(--iman-gold);
  background: var(--iman-card-done);
}
.num {
  flex: none;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--iman-gold);
  color: #06100e;
  font-size: 13px;
  font-weight: 700;
}
.text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.text small {
  color: var(--iman-text-soft);
}
.text .when {
  color: var(--iman-gold);
}
.tags {
  display: flex;
  gap: 6px;
  margin-top: 4px;
}
.tag {
  padding: 2px 8px;
  border: 1px solid var(--iman-gold);
  border-radius: 999px;
  font-size: 11px;
}
.tag.now {
  border-color: var(--iman-emerald);
  background: var(--iman-emerald);
  color: #06100e;
  font-weight: 700;
}
.arabic {
  flex: none;
  font-family: 'Amiri', 'Noto Naskh Arabic', 'Traditional Arabic', 'Geeza Pro', serif;
  font-size: 20px;
  color: var(--iman-gold);
}
.facts {
  margin: 0;
  padding-left: 18px;
  line-height: 1.5;
}
.source {
  font-size: 12px;
  color: var(--iman-gold);
}
.note {
  margin: 0;
  color: var(--iman-text-soft);
  font-size: 13px;
}
</style>
