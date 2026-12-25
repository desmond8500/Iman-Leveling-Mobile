<template>
  <ion-page>
    <ion-content class="iman-content" :fullscreen="true">
      <div class="game">
        <!-- Fin -->
        <template v-if="phase === 'end'">
          <main class="center" role="status">
            <h1>{{ headline }}</h1>
            <p class="soft">{{ detail }}</p>
            <NamesMosaic v-if="mosaic" class="final" :mosaic="mosaic" :dropped="lastPlaced" />
            <template v-else>
              <svg class="medal" viewBox="0 0 200 200" aria-hidden="true">
                <polygon :points="starPoints(100, 100, 96)" />
                <text x="100" y="116" text-anchor="middle">{{ list.length }}</text>
              </svg>
            </template>
            <section v-if="missed.length" class="again">
              <h2>À relire tranquillement</h2>
              <p v-for="x in missed" :key="x.n"><strong>{{ x.translit }}</strong><span>{{ x.french }}</span></p>
            </section>
          </main>
          <footer class="foot"><button type="button" class="cta" @click="leave">Terminer</button></footer>
        </template>

        <template v-else-if="ready">
          <header class="top">
            <button type="button" class="icon" aria-label="Fermer" @click="leave"><ion-icon :icon="close" aria-hidden="true" /></button>
            <svg class="marks" :viewBox="`0 0 ${list.length * 26} 28`" role="img" :aria-label="phase === 'read' ? `Nom ${index + 1} sur ${list.length}` : `${found.size} noms trouvés sur ${list.length}`">
              <polygon v-for="(n, i) in list" :key="n" :class="phase === 'read' ? { seen: i <= index } : { done: i < found.size }" :points="starPoints(13 + i * 26, 14, 11)" />
            </svg>
          </header>

          <!-- Lecture -->
          <template v-if="phase === 'read'">
            <main :key="`r${index}`" class="center appear">
              <p class="soft">Nom {{ card.n }}</p>
              <p class="arabic huge" :class="{ long: card.arabic.includes(' ') }" dir="rtl" lang="ar">{{ card.arabic }}</p>
              <h1>{{ card.translit }}</h1>
              <p class="french">{{ card.french }}</p>
              <p class="explain">{{ card.explanation }}</p>
              <p v-if="partner" class="soft">À citer avec {{ partner.translit }}, {{ partner.french }}.</p>
            </main>
            <footer class="foot">
              <div class="row">
                <button type="button" class="icon" aria-label="Nom précédent" :disabled="!index" @click="index--"><ion-icon :icon="chevronBack" aria-hidden="true" /></button>
                <button type="button" class="cta" @click="index < list.length - 1 ? index++ : startQuiz()">{{ index < list.length - 1 ? 'Nom suivant' : 'Passer au quiz' }}</button>
              </div>
              <button v-if="index < list.length - 1" type="button" class="link" @click="startQuiz">Je les connais déjà, passer au quiz</button>
            </footer>
          </template>

          <!-- Quiz -->
          <template v-else-if="question">
            <main :key="`q${index}`" class="center appear">
              <p class="kicker">{{ TITLES[question.kind] }}</p>
              <div class="prompt">
                <template v-if="question.kind === 'nom'"><strong class="french">{{ asked.french }}</strong></template>
                <template v-else>
                  <span class="arabic big" :class="{ long: asked.arabic.includes(' ') }" dir="rtl" lang="ar">{{ asked.arabic }}</span>
                  <strong v-if="question.kind === 'sens'">{{ asked.translit }}</strong>
                </template>
              </div>
              <div class="choices">
                <button v-for="c in choices" :key="c.n" type="button" :class="{ good: picked && c.n === question.n, bad: picked === c.n && c.n !== question.n }" :disabled="!!picked" @click="pick(c.n)">
                  <template v-if="question.kind === 'nom'"><span>{{ c.translit }}</span><span class="arabic" dir="rtl" lang="ar">{{ c.arabic }}</span></template>
                  <span v-else>{{ question.kind === 'sens' ? c.french : c.translit }}</span>
                </button>
              </div>
            </main>
            <footer class="foot" :class="{ panel: picked }" aria-live="polite">
              <template v-if="picked">
                <p v-if="right"><strong class="ok">C'est bien cela.</strong> {{ asked.explanation }}</p>
                <p v-else><strong>{{ asked.translit }} : {{ asked.french }}.</strong> {{ asked.explanation }} Ce nom reviendra dans un instant.</p>
                <button type="button" class="cta" @click="next">Continuer</button>
              </template>
            </footer>
          </template>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chevronBack, close } from 'ionicons/icons';
import { starPoints } from '@/components/arabic/star';
import NamesMosaic from '@/components/NamesMosaic.vue';
import { nameByNumber, type AllahName } from '@/data/names';
import { VIBRATE, vibrate } from '@/services/vibrate';
import { useNamesStore } from '@/stores/names';
import { buildNamesQuiz, isPlaced, makeNameQuestion, mosaicDone, mosaicNames, mosaicOpen, pickReview, type NameQuestion, type NameQuestionKind } from '@/utils/namesQuiz';

/**
 * Une séance : une mosaïque (`id` = 1 à 11 : lecture puis quiz) ou une révision (`id` = « reviser »).
 * Pas de points ni de vies : une erreur redonne le nom, qui revient un peu plus tard.
 */
const props = defineProps<{ id: string }>();
const store = useNamesStore();
const router = useRouter();
const mosaic = props.id === 'reviser' ? 0 : Number(props.id);

const TITLES: Record<NameQuestionKind, string> = { sens: 'Que signifie ce nom ?', nom: 'Quel nom a ce sens ?', lecture: 'Comment se lit ce nom ?' };
const get = (n: number) => nameByNumber(n) as AllahName;

const phase = ref<'read' | 'quiz' | 'end'>('read');
const ready = ref(false);
/** Noms de la séance. */
const list = ref<number[]>([]);
const questions = ref<NameQuestion[]>([]);
const index = ref(0);
const picked = ref<number | null>(null);
const found = ref(new Set<number>());
const missedSet = ref(new Set<number>());
const lastPlaced = ref<number | null>(null);
let wasDone = false;

const card = computed(() => get(list.value[index.value]));
const partner = computed(() => (card.value.pair ? get(card.value.pair) : undefined));
const question = computed(() => questions.value[index.value]);
const asked = computed(() => get(question.value.n));
const choices = computed(() => question.value.choices.map(get));
const right = computed(() => picked.value === question.value?.n);
const missed = computed(() => [...missedSet.value].map(get));

const completed = computed(() => !!mosaic && !wasDone && mosaicDone(store.data, mosaic));
const headline = computed(() => (completed.value ? 'Mosaïque complète' : mosaic ? 'Noms revus' : 'Révision terminée'));
const detail = computed(() => {
  if (store.current === null && completed.value) return 'Tu as appris les 99 noms. Qu’Allah te permette de L’invoquer par eux.';
  if (completed.value) return `Ces 9 noms sont en place. La mosaïque ${mosaic + 1} est ouverte.`;
  return missed.value.length ? 'Les noms à revoir reviendront en premier la prochaine fois.' : 'Tu les as tous retrouvés.';
});

function startQuiz() {
  questions.value = buildNamesQuiz(list.value, Math.random, mosaic ? ['sens', 'nom'] : ['sens', 'nom', 'lecture']);
  index.value = 0;
  phase.value = 'quiz';
}

function pick(n: number) {
  if (picked.value || !question.value) return;
  picked.value = n;
  const { n: target, kind } = question.value;
  const ok = right.value;
  if (ok) {
    if (mosaic && !isPlaced(store.data, target)) lastPlaced.value = target;
    found.value.add(target);
    vibrate(VIBRATE.count);
  } else {
    missedSet.value.add(target);
    // Le nom revient trois questions plus loin, quand il n'est plus sous les yeux.
    questions.value.splice(index.value + 4, 0, makeNameQuestion(target, kind, Math.random));
  }
  store.answer(target, ok, !!mosaic);
}

function next() {
  picked.value = null;
  if (index.value < questions.value.length - 1) index.value++;
  else phase.value = 'end';
}

const leave = () => {
  if (window.history.state?.back) router.back();
  else void router.replace('/tabs/names/apprendre');
};

onMounted(async () => {
  await store.load();
  if (mosaic) {
    if (!mosaicOpen(store.data, mosaic)) return leave();
    const all = mosaicNames(mosaic).map((x) => x.n);
    wasDone = mosaicDone(store.data, mosaic);
    list.value = wasDone ? all : all.filter((n) => !isPlaced(store.data, n));
  } else {
    list.value = pickReview(store.data, Math.random);
    if (!list.value.length) return leave();
    startQuiz();
  }
  ready.value = true;
});
</script>

<style scoped>
.game {
  box-sizing: border-box;
  min-height: 100%;
  max-width: 560px;
  margin: 0 auto;
  padding: calc(env(safe-area-inset-top) + 10px) 16px calc(env(safe-area-inset-bottom) + 16px);
  display: flex;
  flex-direction: column;
}
.top {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: -10px;
}
.icon {
  flex: none;
  width: 48px;
  height: 48px;
  background: none;
  color: var(--iman-text-soft);
  font-size: 28px;
}
.icon:disabled {
  opacity: 0.25;
}
.marks {
  flex: 1;
  min-width: 0;
  max-height: 28px;
}
.marks polygon {
  fill: var(--iman-card);
  stroke: rgba(255, 255, 255, 0.2);
}
.marks .seen {
  stroke: var(--iman-gold);
}
.marks .done {
  fill: var(--iman-emerald);
  stroke: var(--iman-gold);
}
.center {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 12px 0;
  text-align: center;
}
.center p,
h1,
h2 {
  margin: 0;
}
h1 {
  font-size: 26px;
  font-weight: 700;
}
.soft {
  color: var(--iman-text-soft);
}
.kicker {
  font-size: 17px;
}
.arabic {
  font-family: 'Amiri', 'Noto Naskh Arabic', 'Traditional Arabic', 'Geeza Pro', serif;
}
.huge {
  font-size: 76px;
  line-height: 1.6;
  color: var(--iman-gold);
}
.huge.long {
  font-size: 46px;
}
.french {
  font-size: 20px;
  font-weight: 700;
}
.explain {
  max-width: 420px;
  font-size: 16px;
  line-height: 1.55;
}
.prompt {
  box-sizing: border-box;
  width: 100%;
  min-height: 128px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 10px 16px;
  border: 1px solid rgba(242, 201, 76, 0.3);
  border-radius: 22px;
  background: var(--iman-card);
}
.big {
  font-size: 50px;
  line-height: 1.6;
  color: var(--iman-gold);
}
.big.long {
  font-size: 36px;
}
.prompt .french {
  font-size: 24px;
  color: var(--iman-gold);
}
.choices {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.choices button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 58px;
  padding: 6px 18px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  background: var(--iman-card);
  color: #fff;
  font-size: 17px;
  font-weight: 600;
  text-align: left;
}
.choices .arabic {
  font-size: 25px;
  font-weight: 400;
  white-space: nowrap;
}
.choices .good {
  border-color: var(--iman-gold);
  background: var(--iman-emerald);
  color: #06100e;
}
.choices .bad {
  border-color: var(--iman-gold);
  border-style: dashed;
}
.foot {
  position: sticky;
  bottom: calc(env(safe-area-inset-bottom) + 10px);
  min-height: 110px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 10px;
}
.foot.panel {
  padding: 14px;
  border-radius: 20px;
  background: var(--iman-card-done);
}
.foot p {
  margin: 0;
  font-size: 15px;
  line-height: 1.45;
}
.ok {
  color: var(--iman-gold);
}
.row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.cta {
  flex: none;
  min-height: 54px;
  border-radius: 16px;
  background: var(--iman-gold);
  color: #06100e;
  font-size: 17px;
  font-weight: 700;
}
.row .cta {
  flex: 1;
}
.link {
  min-height: 44px;
  background: none;
  color: var(--iman-gold);
  font-size: 15px;
}
.final {
  max-width: min(358px, 46vh);
}
.medal {
  width: 170px;
}
.medal polygon {
  fill: var(--iman-card);
  stroke: var(--iman-gold);
  stroke-width: 3;
}
.medal text {
  font-size: 48px;
  font-weight: 800;
  fill: var(--iman-gold);
}
.again {
  width: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  border-radius: 16px;
  background: var(--iman-card);
  text-align: left;
}
.again h2 {
  font-size: 15px;
  color: var(--iman-gold);
}
.again p {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 14px;
}
.again span {
  color: var(--iman-text-soft);
  text-align: right;
}
.appear {
  animation: appear 0.22s ease-out;
}
@media (max-height: 700px) {
  .foot {
    min-height: 60px;
  }
  .huge {
    font-size: 54px;
  }
  .prompt {
    min-height: 92px;
  }
  .choices button {
    min-height: 50px;
  }
}
@keyframes appear {
  from {
    opacity: 0;
    transform: translateX(24px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .appear {
    animation: none;
  }
}
</style>
