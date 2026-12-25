<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button default-href="/tabs/more" text="" /></ion-buttons>
        <ion-title>Apprendre l’arabe</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="iman-content" :fullscreen="true">
      <div class="page">
        <div class="wrap">
          <p class="status">
            <strong>Niveau {{ store.level.level }}</strong>
            <span>{{ learned }} {{ world.unit }} sur {{ total }}</span>
            <strong class="gold">Série {{ store.streak }} j</strong>
          </p>

          <nav v-if="playable.length > 1" class="tabs" aria-label="Choisir une mosaïque">
            <button v-for="w in playable" :key="w.n" :ref="(el) => w.n === shownWorld && reveal(el)" type="button" :class="{ on: w.n === shownWorld }" :aria-pressed="w.n === shownWorld" @click="choose(w.n)">
              <ion-icon v-if="worldDone(store.data, w.n)" :icon="checkmarkCircle" aria-label="Terminée" />{{ w.short }}
            </button>
          </nav>

          <header class="title">
            <h2>{{ world.title }}</h2>
            <p>{{ done ? 'Mosaïque terminée : rejoue une pièce quand tu veux' : 'Chaque leçon pose une pièce' }}</p>
          </header>

          <WorldMosaic :world="shownWorld" interactive :selected="piece.id" @select="select" />

          <section class="next" :class="{ locked: !unlocked }" aria-live="polite">
            <div>
              <span class="kicker">{{ kicker }}</span>
              <strong>{{ piece.title }}</strong>
              <span v-if="piece.boss">70 % de réussite valident toute la mosaïque</span>
              <span v-else-if="piece.world === 1" class="ar" lang="ar" dir="rtl">{{ glyphs }}</span>
              <span v-else-if="piece.world === 2 || piece.world === 5">{{ names }}</span>
              <span v-else>{{ piece.items.length }} {{ world.unit }} à découvrir</span>
            </div>
            <button v-if="unlocked" type="button" class="cta" @click="go(piece.id)">{{ stars || done ? 'Rejouer' : piece.boss ? 'Tenter' : 'Jouer' }}</button>
            <ion-icon v-else :icon="lockClosedOutline" aria-label="Verrouillée" />
          </section>

          <button type="button" class="daily" :disabled="!store.known.length" @click="go('jour')">
            <strong>Quiz du jour</strong>
            <span>{{ dailyText }}</span>
            <ion-icon :icon="store.dailyDone ? checkmarkCircle : store.known.length ? chevronForward : lockClosedOutline" aria-hidden="true" />
          </button>

          <template v-if="upcoming.length">
            <h2 class="sub">Les prochaines mosaïques</h2>
            <ul class="worlds">
              <li v-for="w in upcoming" :key="w.n">
                <svg viewBox="0 0 48 48" aria-hidden="true"><polygon :points="starPoints(24, 24, 22, tipsOf(w.n))" /><polygon :points="starPoints(24, 24, 11, tipsOf(w.n))" /></svg>
                <span><strong>{{ w.title }}</strong><small>{{ w.text }}</small></span>
                <em>{{ w.open ? 'À débloquer' : 'Bientôt' }}</em>
              </li>
            </ul>
          </template>
          <p class="note">Encore {{ store.level.next - store.level.into }} XP avant le niveau {{ store.level.level + 1 }}. Les XP d’arabe sont séparés de tes Hasanat.</p>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar, onIonViewWillEnter } from '@ionic/vue';
import { checkmarkCircle, chevronForward, lockClosedOutline } from 'ionicons/icons';
import { starPoints, tipsOf } from '@/components/arabic/star';
import WorldMosaic from '@/components/arabic/WorldMosaic.vue';
import { itemsOf, lessonsOf, WORLDS } from '@/data/arabic';
import { isUnlocked, worldDone, worldUnlocked } from '@/game/arabic/progress';
import { cardOf, DAILY_SIZE } from '@/game/arabic/quiz';
import { playSfx } from '@/services/sfx';
import { arabicVoiceAvailable } from '@/services/speech';
import { useArabicStore } from '@/stores/arabic';

const store = useArabicStore();
const router = useRouter();

/** Monde et pièce choisis à la main ; sinon ceux de la leçon en cours. */
const chosenWorld = ref<number | null>(null);
const chosenPiece = ref<string | null>(null);
const playable = computed(() => WORLDS.filter((w) => worldUnlocked(store.data, w.n)));
const upcoming = computed(() => WORLDS.filter((w) => !worldUnlocked(store.data, w.n)));
const shownWorld = computed(() => chosenWorld.value ?? store.current?.world ?? playable.value.length);
const world = computed(() => WORLDS[shownWorld.value - 1]);
const lessons = computed(() => lessonsOf(shownWorld.value));
const done = computed(() => worldDone(store.data, shownWorld.value));
const total = computed(() => itemsOf(shownWorld.value).length);
const learned = computed(() => itemsOf(shownWorld.value).filter((id) => store.known.includes(id)).length);

const piece = computed(() => lessons.value.find((l) => l.id === (chosenPiece.value ?? store.current?.id)) ?? lessons.value[0]);
const stars = computed(() => store.data.stars[piece.value.id] ?? 0);
const unlocked = computed(() => isUnlocked(store.data, piece.value.id));
const glyphs = computed(() => piece.value.items.map((id) => cardOf(id)?.glyph).join('  '));
const names = computed(() => piece.value.items.map((id) => cardOf(id)?.name).join(', '));
const kicker = computed(() => {
  if (stars.value) return `Pièce posée · ${stars.value} ${stars.value > 1 ? 'étoiles' : 'étoile'} sur 3`;
  if (done.value) return 'Pièce posée grâce au défi';
  if (!unlocked.value) return 'Pose d’abord la pièce précédente';
  if (piece.value.id === store.current?.id) return 'Pièce suivante';
  return piece.value.boss ? 'Tu connais déjà ?' : 'À jouer';
});
const dailyText = computed(() => {
  if (!store.known.length) return 'Après ta première pièce';
  return store.dailyDone ? `Fait : ${store.data.daily?.score} sur ${DAILY_SIZE}` : `${DAILY_SIZE} questions`;
});

/** Garde l'onglet choisi visible. */
let revealed: unknown = null;
function reveal(el: unknown) {
  if (!(el instanceof HTMLElement) || el === revealed) return;
  revealed = el;
  requestAnimationFrame(() => el.parentElement?.scrollTo?.({ left: el.offsetLeft - (el.parentElement.clientWidth - el.offsetWidth) / 2 }));
}

function choose(n: number) {
  playSfx('tap');
  chosenWorld.value = n;
  chosenPiece.value = null;
}
function select(id: string) {
  playSfx('tap');
  chosenPiece.value = id;
}
function go(id: string) {
  playSfx('select');
  void router.push(`/arabe/${id}`);
}

// Une pièce posée : on revient à la leçon suivante, même si une autre avait été choisie à la main.
watch(
  () => store.current?.id,
  () => {
    chosenWorld.value = null;
    chosenPiece.value = null;
  },
);
onIonViewWillEnter(() => {
  void store.load();
  // Vérifiée d'avance, pour que la première leçon démarre sans attendre.
  void arabicVoiceAvailable();
});
</script>

<style scoped>
.page {
  position: relative;
  min-height: 100%;
}
.wrap {
  position: relative;
  max-width: 560px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.status {
  display: flex;
  justify-content: space-between;
  margin: 0;
  font-size: 15px;
}
.status span {
  color: var(--iman-text-soft);
}
.gold,
.kicker {
  color: var(--iman-gold);
}
/* Défile de côté quand les mondes ne tiennent plus sur la largeur. */
.tabs {
  display: flex;
  gap: 8px;
  margin: 0 -16px;
  padding: 0 16px;
  overflow-x: auto;
  scrollbar-width: none;
}
.tabs::-webkit-scrollbar {
  display: none;
}
.tabs button {
  flex: 1 0 auto;
  min-height: 44px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid transparent;
  border-radius: 14px;
  background: var(--iman-card);
  color: var(--iman-text-soft);
  font-size: 15px;
}
.tabs button.on {
  border-color: var(--iman-gold);
  color: #fff;
  font-weight: 700;
}
.tabs ion-icon {
  color: var(--iman-emerald);
  font-size: 18px;
}
.title {
  text-align: center;
}
.title h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
}
.title p {
  margin: 4px 0 0;
  font-size: 14px;
  color: var(--iman-text-soft);
}
.next {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 78px;
  padding: 14px;
  border: 1px solid var(--iman-gold);
  border-radius: 18px;
  background: var(--iman-card);
}
.next.locked {
  border-color: rgba(255, 255, 255, 0.12);
}
.next > div {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 13px;
  color: var(--iman-text-soft);
}
.next .kicker {
  color: var(--iman-gold);
}
.next strong {
  font-size: 18px;
  color: #fff;
}
.next .ar {
  align-self: flex-start;
  font-size: 20px;
  color: #fff;
  white-space: pre;
}
.next > ion-icon {
  font-size: 24px;
  color: var(--iman-text-soft);
}
.cta {
  min-height: 48px;
  padding: 0 20px;
  border-radius: 14px;
  background: var(--iman-gold);
  color: #06100e;
  font-size: 16px;
  font-weight: 700;
}
.daily {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 60px;
  padding: 0 14px;
  border-radius: 18px;
  background: var(--iman-card);
  color: inherit;
  font-size: 14px;
  text-align: left;
}
.daily strong {
  flex: 1;
  font-size: 16px;
}
.daily span {
  color: var(--iman-text-soft);
}
.daily ion-icon {
  font-size: 20px;
  color: var(--iman-gold);
}
.sub {
  margin: 8px 0 0;
  font-size: 18px;
  font-weight: 500;
}
.worlds {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.worlds li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 16px;
  background: var(--iman-card);
}
.worlds svg {
  flex: none;
  width: 44px;
  height: 44px;
}
.worlds polygon {
  fill: none;
  stroke: var(--iman-gold);
  stroke-opacity: 0.7;
  stroke-width: 1.5;
}
.worlds span {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 15px;
}
.worlds small,
.worlds em {
  font-size: 13px;
  font-style: normal;
  color: var(--iman-text-soft);
}
.note {
  margin: 0;
  font-size: 13px;
  text-align: center;
  color: var(--iman-text-soft);
}
</style>
