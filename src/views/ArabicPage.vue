<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button default-href="/tabs/more" text="" /></ion-buttons>
        <ion-title>Apprendre l’arabe</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content ref="content" class="iman-content" :fullscreen="true">
      <div class="wrap">
        <section class="hud" aria-label="Ta progression">
          <span class="lvl"><small>NIV</small>{{ store.level.level }}</span>
          <div class="xp">
            <span class="row"><strong>{{ store.level.into }} / {{ store.level.next }} XP</strong><span>{{ learned }} / {{ total }} {{ world.unit }}</span></span>
            <span class="bar"><i :style="{ transform: `scaleX(${store.level.into / store.level.next})` }" /></span>
          </div>
          <span class="streak" :class="{ on: store.streak }" :aria-label="`Série de ${store.streak} jours`"><ion-icon :icon="flame" aria-hidden="true" />{{ store.streak }}</span>
        </section>

        <button type="button" class="daily" :class="{ done: store.dailyDone }" :disabled="!store.known.length" @click="go('jour')">
          <ion-icon :icon="store.dailyDone ? checkmarkCircle : store.known.length ? flash : lockClosed" aria-hidden="true" />
          <span>
            <strong>Quiz du jour</strong>
            <small>{{ dailyText }}</small>
          </span>
          <b v-if="store.known.length && !store.dailyDone">Jouer</b>
        </button>

        <nav v-if="open(firstOf(2))" class="tabs" aria-label="Choisir un monde">
          <button v-for="w in playable" :key="w.n" type="button" :class="{ on: w.n === selected }" :aria-pressed="w.n === selected" @click="choose(w.n)">
            <ion-icon v-if="worldDone(store.data, w.n)" :icon="checkmarkCircle" aria-label="Terminé" /> Monde {{ w.n }}
          </button>
        </nav>

        <section class="land" :style="{ '--g1': theme.ground[0], '--g2': theme.ground[1] }">
          <WorldBanner :key="selected" :world="selected" class="pano" />
          <header class="world">
            <small>Monde {{ selected }}</small>
            <h2>{{ world.title }}</h2>
            <p>{{ world.text }}</p>
          </header>

          <div ref="track" class="track">
            <svg class="scene" aria-hidden="true">
              <path :d="road" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="34" stroke-linecap="round" />
              <path :d="road" fill="none" :stroke="theme.road" stroke-opacity=".55" stroke-width="26" stroke-linecap="round" />
              <path :d="road" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-dasharray="2 14" stroke-linecap="round" />
              <WorldMotif v-for="(m, i) in decor" :key="i" :kind="m.kind" :transform="`translate(${m.x} ${m.y}) scale(${m.s})`" />
            </svg>
            <ol class="path">
              <li v-for="(l, i) in lessons" :key="l.id" :ref="(el) => (rows[i] = el as HTMLElement)" :style="{ '--x': OFFSETS[i % OFFSETS.length] }">
                <button
                  type="button"
                  class="node"
                  :class="{ done: stars(l.id), current: l.id === store.current?.id, locked: !open(l.id), boss: l.boss }"
                  :disabled="!open(l.id)"
                  :aria-label="`${l.title}${stars(l.id) ? `, ${stars(l.id)} étoiles sur 3` : open(l.id) ? ', à jouer' : ', verrouillé'}`"
                  @click="go(l.id)"
                >
                  <ion-icon v-if="!open(l.id)" :icon="lockClosed" aria-hidden="true" />
                  <ion-icon v-else-if="l.boss" :icon="trophy" aria-hidden="true" />
                  <span v-else lang="ar" :class="{ rule: l.world > 1 }">{{ glyph(l) }}</span>
                </button>
                <CharacterSprite v-if="l.id === store.current?.id" :id="avatar.id" class="hero" :px="2.6" :facing="i % 4 < 2 ? -1 : 1" />
                <span class="cap">
                  <span v-if="stars(l.id)" class="stars" aria-hidden="true"><i v-for="n in 3" :key="n" :class="{ on: n <= stars(l.id) }">★</i></span>
                  <strong>{{ l.title }}</strong>
                  <small v-if="l.boss">{{ stars(l.id) || !open(l.id) ? 'Défi sur tout le monde' : 'Tu connais déjà ? Tente le défi' }}</small>
                  <small v-else-if="l.world === 1" lang="ar" dir="rtl">{{ l.items.map((id) => cardOf(id)?.glyph).join(' ') }}</small>
                </span>
              </li>
            </ol>
          </div>
        </section>

        <h2 v-if="upcoming.length" class="next">La suite du voyage</h2>
        <ul class="worlds">
          <li v-for="w in upcoming" :key="w.n">
            <WorldBanner :world="w.n" />
            <span class="wtext"><strong>{{ w.n }}. {{ w.title }}</strong><small>{{ w.text }}</small></span>
            <em>{{ w.open ? `Après le monde ${w.n - 1}` : 'Bientôt' }}</em>
          </li>
        </ul>
        <p class="note">Les XP d’arabe sont séparés de tes Hasanat.</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar, onIonViewWillEnter } from '@ionic/vue';
import { checkmarkCircle, flame, flash, lockClosed, trophy } from 'ionicons/icons';
import WorldBanner from '@/components/arabic/WorldBanner.vue';
import WorldMotif from '@/components/arabic/WorldMotif.vue';
import { themeOf } from '@/components/arabic/worlds';
import CharacterSprite from '@/components/CharacterSprite.vue';
import { itemsOf, lessonsOf, WORLDS, type ArabicLesson } from '@/data/arabic';
import { isUnlocked, worldDone, worldUnlocked } from '@/game/arabic/progress';
import { cardOf, DAILY_SIZE } from '@/game/arabic/quiz';
import { playSfx } from '@/services/sfx';
import { useArabicStore } from '@/stores/arabic';
import { useAvatarStore } from '@/stores/avatar';

/** Décalage de chaque étape : dessine le chemin sinueux. */
const OFFSETS = [0, 1, 0, -1];
const store = useArabicStore();
const avatar = useAvatarStore();
const router = useRouter();

/** Monde choisi à la main ; sinon celui de la leçon en cours. */
const chosen = ref<number | null>(null);
const playable = computed(() => WORLDS.filter((w) => worldUnlocked(store.data, w.n)));
const upcoming = computed(() => WORLDS.filter((w) => !worldUnlocked(store.data, w.n)));
const selected = computed(() => chosen.value ?? store.current?.world ?? playable.value.length);
const world = computed(() => WORLDS[selected.value - 1]);
const lessons = computed(() => lessonsOf(selected.value));
const total = computed(() => itemsOf(selected.value).length);
const learned = computed(() => itemsOf(selected.value).filter((id) => store.known.includes(id)).length);
const theme = computed(() => themeOf(selected.value));
const firstOf = (n: number) => lessonsOf(n)[0].id;
const glyph = (l: ArabicLesson) => cardOf(l.items[l.world === 1 ? 1 : 0])?.glyph;
function choose(n: number) {
  playSfx('tap');
  chosen.value = n;
}

// La route et le décor suivent la position réelle des étapes (largeur d'écran, taille du texte).
const NODE_Y = 36;
const track = ref<HTMLElement>();
const rows: HTMLElement[] = [];
const points = ref<Array<{ x: number; y: number }>>([]);
const width = ref(0);
function measure() {
  const w = track.value?.clientWidth ?? 0;
  if (!w) return;
  width.value = w;
  const step = Math.min(window.innerWidth * 0.2, 96);
  points.value = rows.slice(0, lessons.value.length).filter(Boolean).map((el, i) => ({ x: w / 2 + OFFSETS[i % OFFSETS.length] * step, y: el.offsetTop + NODE_Y }));
}
const road = computed(() => {
  const [first, ...rest] = points.value;
  if (!first) return '';
  let prev = first;
  return `M${width.value / 2} -30L${first.x} ${first.y}${rest
    .map((p) => {
      const mid = (prev.y + p.y) / 2;
      const d = `C${prev.x} ${mid} ${p.x} ${mid} ${p.x} ${p.y}`;
      prev = p;
      return d;
    })
    .join('')}`;
});
/** Un grand objet en face de chaque virage, un petit au bord des étapes centrales. */
const decor = computed(() =>
  points.value.map((p, i) => {
    const side = OFFSETS[i % OFFSETS.length];
    const w = width.value;
    return side
      ? { kind: theme.value.motifs[0], x: side > 0 ? w * 0.17 : w * 0.83, y: p.y + 46, s: 1.15 }
      : { kind: theme.value.motifs[1], x: i % 4 ? w * 0.86 : w * 0.13, y: p.y + 74, s: 0.85 };
  }),
);
let observer: ResizeObserver | undefined;
onMounted(() => {
  refresh();
  if (typeof ResizeObserver === 'undefined' || !track.value) return;
  observer = new ResizeObserver(refresh);
  observer.observe(track.value);
});
// Changement de monde : on repart du haut, là où commence le nouveau chemin.
const content = ref<InstanceType<typeof IonContent>>();
let shown = 0;
function showWorldStart() {
  if (shown && shown !== selected.value) void content.value?.$el?.scrollToTop?.(300);
  shown = selected.value;
}
// Page cachée pendant une partie : largeur nulle, puis de nouveau mesurée quand elle réapparaît.
function refresh() {
  if (!track.value?.clientWidth) return;
  measure();
  showWorldStart();
}
watch(selected, () => void nextTick(refresh));
// Un monde gagné : on montre le suivant, même si un autre avait été choisi à la main.
watch(() => store.current?.world, () => (chosen.value = null));
onBeforeUnmount(() => observer?.disconnect());

const stars = (id: string) => store.data.stars[id] ?? 0;
const open = (id: string) => isUnlocked(store.data, id);
const dailyText = computed(() => {
  if (!store.known.length) return 'Termine la première leçon pour l’ouvrir';
  if (store.dailyDone) return `Fait : ${store.data.daily?.score} / ${DAILY_SIZE}. Tu peux t’entraîner encore`;
  return `${DAILY_SIZE} questions pour garder ta série`;
});

function go(id: string) {
  playSfx('select');
  void router.push(`/arabe/${id}`);
}

onIonViewWillEnter(() => {
  chosen.value = null;
  void store.load();
  if (!avatar.loaded) void avatar.load();
});
</script>

<style scoped>
.wrap {
  max-width: 560px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.hud {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 18px;
  background: var(--iman-card);
}
.lvl {
  flex: none;
  display: grid;
  place-content: center;
  justify-items: center;
  width: 50px;
  height: 50px;
  border-radius: 14px;
  background: var(--iman-gold);
  color: #06100e;
  font-size: 20px;
  font-weight: 800;
  line-height: 1;
}
.lvl small {
  font-size: 9px;
}
.xp {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.row {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
}
.row span,
.note {
  color: var(--iman-text-soft);
}
.bar {
  height: 10px;
  border-radius: 5px;
  background: rgba(0, 0, 0, 0.35);
  overflow: hidden;
}
.bar i {
  display: block;
  height: 100%;
  border-radius: 5px;
  background: var(--iman-emerald);
  transform-origin: left;
  transition: transform 0.5s ease-out;
}
.streak {
  display: flex;
  align-items: center;
  gap: 3px;
  font-weight: 800;
  color: var(--iman-text-soft);
}
.streak.on {
  color: #ff9d3c;
}
.streak ion-icon {
  font-size: 22px;
}
.daily {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border-radius: 18px;
  background: var(--iman-gold);
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.35);
  color: #06100e;
  font-size: 15px;
  text-align: left;
}
.daily:active:not(:disabled) {
  transform: translateY(3px);
}
.daily.done,
.daily:disabled {
  background: var(--iman-card-done);
  box-shadow: none;
  color: inherit;
}
.daily > ion-icon {
  flex: none;
  font-size: 28px;
}
.daily span {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.daily b {
  padding: 7px 14px;
  border-radius: 999px;
  background: #06100e;
  color: #fff;
  font-size: 13px;
}
.tabs {
  display: flex;
  gap: 8px;
}
.tabs button {
  flex: 1;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 14px;
  background: var(--iman-card);
  color: var(--iman-text-soft);
  font-size: 15px;
  font-weight: 700;
}
.tabs button.on {
  background: var(--iman-emerald);
  color: #06100e;
}
.land {
  position: relative;
  margin: 4px -16px 0;
  background: linear-gradient(var(--g1), var(--g2));
  color: #fff;
  overflow: hidden;
}
@media (min-width: 600px) {
  .land {
    margin: 4px 0 0;
    border-radius: 24px;
  }
}
.pano {
  display: block;
  width: 100%;
  height: 180px;
}
.world {
  position: absolute;
  top: 14px;
  left: 16px;
  padding: 8px 14px 10px;
  border-radius: 14px;
  background: rgba(6, 16, 24, 0.62);
}
.track {
  position: relative;
  padding: 14px 0 28px;
}
.scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.world small {
  color: #f2c94c;
  font-weight: 700;
}
.world h2 {
  margin: 0;
  font-size: 19px;
}
.world p {
  margin: 0;
  font-size: 13px;
}
.path {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 26px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.path li {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  transform: translateX(calc(var(--x) * min(20vw, 96px)));
}
.node {
  width: 78px;
  height: 72px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--iman-card-done);
  box-shadow: 0 7px 0 rgba(0, 0, 0, 0.45), inset 0 3px 0 rgba(255, 255, 255, 0.14);
  color: #fff;
  font-size: 34px;
  font-weight: 700;
}
.node span {
  line-height: 1;
}
/* Un signe seul est petit : on l'agrandit. */
.node .rule {
  font-size: 40px;
  line-height: 1.3;
}
.node.done {
  background: var(--iman-emerald);
  color: #06100e;
}
.node.current {
  background: var(--iman-gold);
  color: #06100e;
  outline: 3px solid var(--iman-gold);
  outline-offset: 6px;
  animation: pulse 1.8s ease-in-out infinite;
}
.node.locked {
  color: var(--iman-text-soft);
  font-size: 24px;
}
.node.boss {
  width: 94px;
  height: 88px;
  border-radius: 28px;
}
.node:active:not(:disabled) {
  transform: translateY(4px);
}
.hero {
  position: absolute;
  top: -8px;
  left: calc(50% + 58px);
  pointer-events: none;
}
.cap {
  padding: 4px 12px 5px;
  border-radius: 14px;
  background: rgba(6, 16, 24, 0.66);
  display: flex;
  flex-direction: column;
  align-items: center;
  font-size: 14px;
}
.cap small {
  font-size: 15px;
  color: #d5e2de;
}
.stars i {
  font-style: normal;
  font-size: 17px;
  color: rgba(255, 255, 255, 0.2);
}
.stars i.on {
  color: var(--iman-gold);
}
.next {
  margin: 6px 0 0;
  font-size: 16px;
}
.worlds {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.worlds li {
  position: relative;
  border-radius: 16px;
  background: var(--iman-card);
  overflow: hidden;
}
.worlds svg {
  display: block;
  width: 100%;
  height: 140px;
  filter: saturate(0.75) brightness(0.85);
}
.wtext {
  display: flex;
  flex-direction: column;
  padding: 10px 14px 12px;
  font-size: 14px;
}
.worlds em {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(6, 16, 24, 0.7);
  color: #fff;
  font-size: 12px;
  font-style: normal;
}
.worlds small {
  font-size: 12px;
  color: var(--iman-text-soft);
}
.note {
  margin: 0;
  font-size: 12px;
  text-align: center;
}
@keyframes pulse {
  50% {
    outline-offset: 10px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .node.current {
    animation: none;
  }
}
</style>
