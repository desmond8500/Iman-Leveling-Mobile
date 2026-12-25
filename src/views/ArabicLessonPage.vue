<template>
  <ion-page>
    <ion-content class="iman-content" :fullscreen="true">
      <div class="page">
        <div class="game">
          <!-- Résultat -->
          <template v-if="result">
            <Confetti v-if="completed" />
            <div class="center result" role="status">
              <h1>{{ headline }}</h1>
              <p class="soft">{{ detail }}</p>
              <WorldMosaic v-if="lesson" :world="lesson.world" :dropped="placed ? lesson.id : undefined" />
              <svg v-else class="medal" viewBox="0 0 200 200" role="img" :aria-label="`${result.firstTry} bonnes réponses sur ${result.total}`">
                <polygon :points="starPoints(100, 100, 96)" />
                <text x="100" y="116" text-anchor="middle">{{ result.firstTry }} / {{ result.total }}</text>
              </svg>
              <div class="stars" role="img" :aria-label="`${result.stars} étoiles sur 3`"><i v-for="n in 3" :key="n" :class="{ on: n <= result.stars }" :style="{ animationDelay: `${0.5 + n * 0.18}s` }">★</i></div>
              <dl>
                <div><dd>{{ result.firstTry }} / {{ result.total }}</dd><dt>du premier coup</dt></div>
                <div><dd>+{{ result.xp }}</dd><dt>XP gagnés</dt></div>
                <div><dd>{{ store.streak }} {{ store.streak > 1 ? 'jours' : 'jour' }}</dd><dt>de série</dt></div>
              </dl>
              <p v-if="result.leveledUp" class="up">Niveau {{ store.level.level }} atteint !</p>
            </div>
            <button type="button" class="cta" @click="leave">Continuer</button>
          </template>

          <template v-else-if="step">
            <header class="top">
              <button type="button" class="close" aria-label="Quitter la leçon" @click="askLeave"><ion-icon :icon="close" aria-hidden="true" /></button>
              <svg class="marks" :viewBox="`0 0 ${marks.length * 26} 28`" role="img" :aria-label="`${marks.filter((m) => m !== 'todo').length} questions sur ${marks.length}`">
                <polygon v-for="(m, i) in marks" :key="i" :class="m" :points="starPoints(13 + i * 26, 14, 11)" />
              </svg>
            </header>

            <!-- Nouveauté -->
            <div v-if="step.type === 'learn' && card" :key="`l${index}`" class="center appear">
              <p class="kicker">{{ card.kicker }}</p>
              <button v-if="card.parts" type="button" class="phrasebox" lang="ar" dir="rtl" :disabled="!voice" @click="say(card.say)">
                {{ card.glyph }}
                <ion-icon v-if="voice" :icon="volumeHigh" aria-label="Écouter" />
              </button>
              <button v-else type="button" class="big" :class="{ small: bareLength(card.glyph) > 2, tiny: bareLength(card.glyph) > 5 }" lang="ar" dir="rtl" :aria-label="voice ? `Écouter : ${card.name}` : card.name" @click="say(card.say)">
                <svg viewBox="0 0 200 200" aria-hidden="true"><polygon :points="starPoints(100, 100, 97, tips)" /></svg>
                <span>{{ card.glyph }}</span>
                <ion-icon v-if="voice" :icon="volumeHigh" aria-hidden="true" />
              </button>
              <WordPicture v-if="card.picture" class="cardpic" :picture="card.picture" :label="card.name" />
              <h1>{{ card.name }}</h1>
              <p class="soft">{{ card.text }}</p>
              <div v-if="card.parts" class="forms parts" dir="rtl">
                <span v-for="(x, i) in card.parts" :key="i"><b lang="ar">{{ x.ar }}</b><small dir="ltr">{{ x.fr }}</small></span>
              </div>
              <div v-if="card.forms" class="forms" dir="rtl">
                <span v-for="f in card.forms" :key="f.label"><b lang="ar">{{ f.text }}</b><small>{{ f.label }}</small></span>
              </div>
              <p v-if="card.tip" class="tip" :dir="/[؀-ۿ]/.test(card.tip) ? 'rtl' : undefined">{{ card.tip }}</p>
              <button v-if="card.word" type="button" class="word" :disabled="!voice" @click="say(card.word?.ar ?? '')">
                <b lang="ar" dir="rtl">{{ card.word.ar }}</b>
                <span>{{ card.word.tr }} · <strong>{{ card.word.fr }}</strong></span>
              </button>
            </div>

            <!-- Question -->
            <div v-else-if="question" :key="`q${index}`" class="center appear">
              <p class="kicker">{{ question.title }}</p>
              <button
                v-if="question.prompt"
                type="button"
                class="prompt"
                :class="{ ar: question.promptArabic, phrase: question.prompt.length > 12, sentence: question.sentence }"
                :lang="question.promptArabic ? 'ar' : undefined"
                :dir="question.promptArabic ? 'rtl' : undefined"
                :disabled="!canListen"
                @click="say(question.say)"
              >
                {{ question.prompt }}
                <ion-icon v-if="canListen" :icon="volumeHigh" aria-label="Écouter" />
              </button>
              <WordPicture v-if="question.picture" class="bigpic" :picture="question.picture" label="Image à reconnaître" />
              <button v-if="question.kind === 'listen'" type="button" class="hear" aria-label="Réécouter le mot" @click="say(question.say)"><ion-icon :icon="volumeHigh" aria-hidden="true" /></button>
              <p v-if="question.hint" class="soft">
                {{ question.hint }}
                <button v-if="question.tiles && canListen" type="button" class="listen" aria-label="Écouter le mot" @click="say(question.say)"><ion-icon :icon="volumeHigh" aria-hidden="true" /></button>
              </p>
              <MatchPairs v-if="question.pairs" :pairs="question.pairs" :order="question.order ?? []" @answer="pick" @say="say" />
              <BuildWord v-else-if="question.tiles" :tiles="question.tiles" :answer="question.answer" :done="!!picked" :words="question.sentence" @answer="pick" />
              <div v-else class="choices" :class="{ tiles: asStars, rows: question.sentence && !['gap', 'complete'].includes(question.kind) }">
                <button
                  v-for="c in question.choices"
                  :key="c.id"
                  type="button"
                  :class="{ ar: question.choicesArabic, long: question.choicesArabic && c.text.length > 3, xl: question.choicesArabic && bareLength(c.text) > 7, good: picked && c.id === question.answer, bad: picked === c.id && c.id !== question.answer }"
                  :lang="question.choicesArabic ? 'ar' : undefined"
                  :aria-label="c.label ?? c.text"
                  :disabled="!!picked"
                  @click="pick(c.id)"
                >
                  <svg v-if="asStars" viewBox="0 0 170 170" aria-hidden="true"><polygon :points="starPoints(85, 85, 81, tips)" /></svg>
                  <span>{{ c.text }}</span>
                </button>
              </div>
            </div>

            <footer class="foot" :class="{ panel: picked }" aria-live="polite">
              <p v-if="picked && question" :class="right ? 'good' : 'bad'">
                <strong>{{ right ? (combo >= 3 ? `Combo ×${combo} !` : 'Bravo !') : 'Presque !' }}</strong>
                <span v-if="!right && question.pairs">&nbsp;Encore quelques paires à revoir.</span>
                <span v-else-if="!right">&nbsp;C’était <b lang="ar">{{ question.correction.ar }}</b> ({{ question.correction.text }}). On y revient tout à l’heure.</span>
              </p>
              <button v-if="step.type === 'learn' || picked" type="button" class="cta" @click="next">{{ step.type === 'learn' ? 'J’ai compris' : 'Continuer' }}</button>
            </footer>
          </template>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { alertController, IonContent, IonIcon, IonPage } from '@ionic/vue';
import { close, volumeHigh } from 'ionicons/icons';
import BuildWord from '@/components/arabic/BuildWord.vue';
import MatchPairs from '@/components/arabic/MatchPairs.vue';
import { starPoints, tipsOf } from '@/components/arabic/star';
import WorldMosaic from '@/components/arabic/WorldMosaic.vue';
import WordPicture from '@/components/arabic/WordPicture.vue';
import Confetti from '@/components/Confetti.vue';
import { lessonById } from '@/data/arabic';
import { bare } from '@/data/arabicSpelling';
import { isUnlocked, weakness, worldDone, type Answer, type Outcome } from '@/game/arabic/progress';
import { buildDaily, buildLesson, cardOf, makeQuestion, seeded, type Step } from '@/game/arabic/quiz';
import { buzz, playSfx } from '@/services/sfx';
import { arabicVoiceAvailable, speakArabic } from '@/services/speech';
import { useArabicStore } from '@/stores/arabic';

/** Une partie : leçon (`id`) ou quiz du jour (`id` = « jour »). Une question ratée revient à la fin. */
const props = defineProps<{ id: string }>();
const store = useArabicStore();
const router = useRouter();
const daily = props.id === 'jour';
const lesson = lessonById(props.id);
const tips = tipsOf(lesson?.world ?? 1);

const steps = ref<Step[]>([]);
const index = ref(0);
const picked = ref<string | null>(null);
const combo = ref(0);
const answers = ref<Answer[]>([]);
const result = ref<Outcome | null>(null);
const voice = ref(false);
/** Une étoile par question prévue ; une question ratée est « à reprendre » jusqu'à sa réussite. */
const marks = ref<Array<'todo' | 'ok' | 'miss' | 'fixed'>>([]);
/** Étoile concernée par chaque étape (−1 pour une carte). */
const owner: number[] = [];
/** État avant la partie, pour savoir ce qu'elle a changé. */
let wasPlaced = false;
let wasComplete = false;
let rng = Math.random as () => number;

const step = computed(() => steps.value[index.value]);
const question = computed(() => (step.value?.type === 'question' ? step.value.question : null));
const card = computed(() => (step.value?.type === 'learn' ? cardOf(step.value.item) : undefined));
const right = computed(() => picked.value === question.value?.answer);
/** Lettres et syllabes tiennent dans une étoile ; les mots restent sur des cartes. */
const asStars = computed(() => !!question.value?.choicesArabic && !question.value.sentence && question.value.choices.every((c) => c.text.length <= 3));

const placed = computed(() => !!result.value?.stars && !wasPlaced);
const completed = computed(() => !!lesson && !!result.value?.stars && !wasComplete && worldDone(store.data, lesson.world));
const headline = computed(() => {
  if (!lesson) return 'Quiz terminé !';
  if (!result.value?.stars) return 'Pas encore !';
  return completed.value ? 'Mosaïque terminée !' : placed.value ? 'Une pièce de plus !' : 'Leçon revue !';
});
const detail = computed(() => {
  if (!lesson) return result.value?.xp ? 'Reviens demain pour continuer ta série' : 'Entraînement libre, sans XP';
  if (!result.value?.stars) return 'Il faut 70 % de réussite du premier coup. Entraîne-toi et reviens !';
  if (completed.value) return 'Toutes les pièces sont en place';
  return placed.value ? `« ${lesson.title} » rejoint ta mosaïque` : `« ${lesson.title} » est déjà dans ta mosaïque`;
});

// Certaines questions se liraient toutes seules : la voix n'arrive alors qu'après la réponse.
const canListen = computed(() => voice.value && !!question.value && (!question.value.spoiler || !!picked.value));

const bareLength = (text: string) => bare(text).length;

function say(text: string) {
  if (voice.value && text) void speakArabic(text);
}

function pick(c: string) {
  if (picked.value || !question.value) return;
  picked.value = c;
  const ok = right.value;
  const mark = owner[index.value];
  if (marks.value[mark] === 'todo') {
    answers.value.push({ item: question.value.item, ok });
    marks.value[mark] = ok ? 'ok' : 'miss';
  } else if (ok) marks.value[mark] = 'fixed';
  combo.value = ok ? combo.value + 1 : 0;
  playSfx(ok ? 'good' : 'bad');
  buzz(ok ? 15 : [30, 40, 30]);
  if (!ok) {
    owner.push(mark);
    steps.value.push({ type: 'question', question: makeQuestion(question.value.item, question.value.variant, store.known, rng, voice.value) });
  }
}

/** Lit la nouveauté, ou le mot à reconnaître à l'oreille. */
function announce() {
  if (card.value) say(card.value.say);
  else if (question.value?.kind === 'listen') say(question.value.say);
}

async function next() {
  if (index.value < steps.value.length - 1) {
    picked.value = null;
    index.value++;
    announce();
    return;
  }
  result.value = await store.complete(daily ? null : props.id, answers.value);
  playSfx('level');
}

/** Retour au chemin ; ouvert par un lien direct, il n'y a pas de page précédente dans l'app. */
const leave = () => {
  if (window.history.state?.back) router.back();
  else void router.replace('/tabs/arabe');
};

async function askLeave() {
  if (!index.value) return leave();
  const alert = await alertController.create({
    header: 'Quitter la partie ?',
    message: 'Cette partie ne sera pas enregistrée.',
    buttons: [
      { text: 'Rester', role: 'cancel' },
      { text: 'Quitter', handler: leave },
    ],
  });
  await alert.present();
}

onMounted(async () => {
  await store.load();
  if (daily ? !store.known.length : !lesson || !isUnlocked(store.data, props.id)) return leave();
  // La recherche d'une voix peut durer : on ne retarde pas la partie, les boutons d'écoute suivront.
  const checking = arabicVoiceAvailable().then((ok) => (voice.value = ok));
  await Promise.race([checking, new Promise((resolve) => setTimeout(resolve, 200))]);
  // Même quiz toute la journée ; un nouvel entraînement ou une leçon change à chaque fois.
  rng = seeded(daily && !store.dailyDone ? `jour-${store.today}` : `${props.id}-${Date.now()}`);
  steps.value = daily
    ? buildDaily(store.known, (id) => weakness(store.data, id), rng, voice.value).map((q) => ({ type: 'question', question: q }))
    : buildLesson(lesson!, rng, voice.value);
  let count = 0;
  for (const s of steps.value) owner.push(s.type === 'question' ? count++ : -1);
  marks.value = Array.from({ length: count }, () => 'todo');
  wasComplete = !!lesson && worldDone(store.data, lesson.world);
  wasPlaced = wasComplete || !!store.data.stars[props.id];
  announce();
});
</script>

<style scoped>
.page {
  position: relative;
  min-height: 100%;
  display: flex;
}
.game {
  position: relative;
  box-sizing: border-box;
  width: 100%;
  max-width: 560px;
  margin: 0 auto;
  padding: calc(env(safe-area-inset-top) + 12px) 16px calc(env(safe-area-inset-bottom) + 16px);
  display: flex;
  flex-direction: column;
}
.top {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: -10px;
}
.close {
  flex: none;
  width: 44px;
  height: 44px;
  background: none;
  color: var(--iman-text-soft);
  font-size: 28px;
}
.marks {
  flex: 1;
  min-width: 0;
  max-height: 28px;
}
.marks polygon {
  fill: var(--iman-card);
  stroke: rgba(255, 255, 255, 0.18);
}
.marks .ok {
  fill: var(--iman-gold);
  stroke: var(--iman-gold);
}
.marks .miss {
  fill: none;
  stroke: #ff8a7a;
  stroke-width: 2;
}
.marks .fixed {
  fill: var(--iman-emerald);
  stroke: var(--iman-emerald);
}
.center {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 16px 0;
  text-align: center;
}
.center p,
.center h1 {
  margin: 0;
}
h1 {
  font-size: 26px;
  font-weight: 700;
}
.kicker {
  font-size: 17px;
}
.soft {
  color: var(--iman-text-soft);
}
.big {
  position: relative;
  width: 200px;
  height: 200px;
  background: none;
  color: var(--iman-gold);
  font-size: 84px;
}
.big.small {
  font-size: 58px;
}
.big.tiny {
  font-size: 34px;
}
.cardpic {
  font-size: 40px;
}
.bigpic {
  min-height: 132px;
  font-size: 92px;
}
.hear {
  width: 116px;
  height: 116px;
  border: 2px solid var(--iman-gold);
  border-radius: 50%;
  background: var(--iman-card);
  color: var(--iman-gold);
  font-size: 48px;
}
.prompt.phrase {
  font-size: 34px;
}
.prompt.ar.phrase {
  font-size: 46px;
}
.prompt.sentence {
  font-size: 26px;
}
.prompt.ar.sentence {
  padding-bottom: 14px;
  font-size: 38px;
  line-height: 1.6;
}
.big svg,
.tiles svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.big polygon {
  fill: var(--iman-card);
  stroke: var(--iman-gold);
  stroke-width: 2.5;
}
.big span {
  position: relative;
  display: block;
  margin-top: -14px;
  line-height: 1.3;
}
.prompt {
  position: relative;
  box-sizing: border-box;
  min-width: 150px;
  padding: 4px 26px;
  border-radius: 22px;
  background: none;
  color: var(--iman-gold);
  font-size: 46px;
  font-weight: 700;
  opacity: 1;
}
.prompt.ar {
  width: 100%;
  min-height: 132px;
  border: 1px solid rgba(242, 201, 76, 0.3);
  background: var(--iman-card);
  font-size: 66px;
  font-weight: 500;
  line-height: 1.4;
}
.big ion-icon,
.prompt ion-icon {
  position: absolute;
  right: 12px;
  bottom: 12px;
  font-size: 22px;
  color: var(--iman-gold);
}
.big ion-icon {
  right: 50%;
  bottom: 24px;
  transform: translateX(50%);
}
.listen {
  width: 40px;
  height: 40px;
  background: none;
  color: var(--iman-gold);
  font-size: 22px;
  vertical-align: middle;
}
.forms {
  display: flex;
  gap: 8px;
}
.forms span {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 82px;
  box-sizing: border-box;
  padding: 6px 10px 8px;
  border-radius: 14px;
  background: var(--iman-card);
}
.forms b {
  font-size: 32px;
  font-weight: 500;
}
.forms small {
  color: var(--iman-text-soft);
}
.tip {
  font-size: 14px;
  color: var(--iman-gold);
}
.word {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 6px 18px;
  border-radius: 14px;
  background: var(--iman-card);
  color: inherit;
  font-size: 15px;
}
.word b {
  font-size: 30px;
  font-weight: 500;
  color: var(--iman-gold);
}
.choices {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 8px;
}
.choices button {
  position: relative;
  min-height: 84px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 18px;
  background: var(--iman-card);
  color: #fff;
  font-size: 21px;
  font-weight: 700;
}
.choices button.ar {
  font-size: 32px;
  font-weight: 500;
}
.choices button.ar.xl {
  font-size: 24px;
}
.choices.rows {
  grid-template-columns: 1fr;
  gap: 10px;
}
.choices.rows button {
  min-height: 60px;
  padding: 6px 16px;
  font-size: 17px;
}
.choices.rows button.ar {
  padding-bottom: 10px;
  font-size: 25px;
  line-height: 1.5;
}
.phrasebox {
  position: relative;
  width: 100%;
  min-height: 130px;
  padding: 10px 20px 16px;
  border: 1px solid var(--iman-gold);
  border-radius: 22px;
  background: var(--iman-card);
  color: var(--iman-gold);
  font-size: 42px;
  line-height: 1.6;
  opacity: 1;
}
.phrasebox ion-icon {
  position: absolute;
  right: 12px;
  bottom: 12px;
  font-size: 22px;
}
.parts {
  flex-wrap: wrap;
  justify-content: center;
}
.forms.parts span {
  padding: 6px 12px 10px;
}
.forms.parts b {
  font-size: 26px;
}
.choices .good {
  border-color: var(--iman-gold);
  background: var(--iman-emerald);
  color: #06100e;
}
.choices .bad {
  border-color: #ff8a7a;
  background: #6d2a26;
  animation: shake 0.3s;
}
/* Lettres et syllabes : chaque choix est une pièce de mosaïque. */
.choices.tiles {
  max-width: 372px;
  gap: 10px;
}
.choices.tiles button {
  justify-self: center;
  width: min(170px, 100%);
  min-height: 0;
  aspect-ratio: 1;
  border: 0;
  background: none;
  font-size: 54px;
}
.tiles span {
  position: relative;
  display: block;
  margin-top: -10px;
  line-height: 1.3;
}
.tiles polygon {
  fill: var(--iman-card);
  stroke: rgba(255, 255, 255, 0.2);
  stroke-width: 2;
}
.tiles .good polygon {
  fill: var(--iman-emerald);
  stroke: var(--iman-gold);
  stroke-width: 3;
}
.tiles .bad polygon {
  fill: #6d2a26;
  stroke: #ff8a7a;
}
.foot {
  position: sticky;
  bottom: calc(env(safe-area-inset-bottom) + 10px);
  min-height: 118px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 12px;
}
.foot.panel {
  box-sizing: border-box;
  padding: 14px;
  border-radius: 20px;
  background: var(--iman-card);
}
.foot p {
  margin: 0;
  font-size: 15px;
  line-height: 1.4;
}
.foot .good strong {
  color: var(--iman-emerald);
}
.foot .bad strong {
  color: #ff9d8f;
}
.foot b {
  font-size: 19px;
}
.cta {
  width: 100%;
  min-height: 54px;
  border-radius: 16px;
  background: var(--iman-gold);
  color: #06100e;
  font-size: 17px;
  font-weight: 700;
}
.cta:active,
.choices button:active:not(:disabled) {
  transform: scale(0.97);
}
.result .mosaic {
  max-width: min(358px, 44vh);
}
.medal {
  width: 190px;
}
.medal polygon {
  fill: var(--iman-card);
  stroke: var(--iman-gold);
  stroke-width: 3;
}
.medal text {
  font-size: 44px;
  font-weight: 800;
  fill: var(--iman-gold);
}
.stars i {
  display: inline-block;
  font-style: normal;
  font-size: 44px;
  line-height: 1;
  color: rgba(255, 255, 255, 0.18);
}
.stars i.on {
  color: var(--iman-gold);
  animation: pop 0.4s backwards;
}
dl {
  width: 100%;
  display: flex;
  gap: 10px;
  margin: 4px 0;
}
dl div {
  flex: 1;
  padding: 12px 4px;
  border-radius: 16px;
  background: var(--iman-card);
}
dt {
  font-size: 13px;
  color: var(--iman-text-soft);
}
dd {
  margin: 0 0 2px;
  font-size: 19px;
  font-weight: 700;
}
.up {
  font-weight: 700;
  color: var(--iman-gold);
}
.appear {
  animation: appear 0.22s ease-out;
}
@media (max-height: 700px) {
  .foot {
    min-height: 60px;
  }
  .big {
    width: 140px;
    height: 140px;
    font-size: 58px;
  }
  .big.small {
    font-size: 40px;
  }
  .center {
    gap: 8px;
    padding: 6px 0;
  }
  .choices button {
    min-height: 66px;
  }
  .choices.tiles button {
    width: 116px;
    font-size: 38px;
  }
  .prompt.ar {
    min-height: 90px;
    font-size: 48px;
  }
}
@keyframes appear {
  from {
    opacity: 0;
    transform: translateX(24px);
  }
}
@keyframes shake {
  25% {
    transform: translateX(-6px);
  }
  75% {
    transform: translateX(6px);
  }
}
@keyframes pop {
  from {
    opacity: 0;
    transform: scale(0.2);
  }
  70% {
    transform: scale(1.25);
  }
}
@media (prefers-reduced-motion: reduce) {
  .appear,
  .choices .bad,
  .stars i.on {
    animation: none;
  }
}
</style>
