<template>
  <ion-page>
    <ion-content class="iman-content" :fullscreen="true">
      <div class="game">
        <!-- Résultat -->
        <template v-if="result">
          <Confetti v-if="result.stars === 3" />
          <div class="center result" role="status">
            <CharacterSprite :id="avatar.id" anim="happy" :px="5" />
            <h1>{{ result.stars === 3 ? 'Excellent !' : result.stars === 2 ? 'Bien joué !' : 'Leçon terminée !' }}</h1>
            <div class="stars" :aria-label="`${result.stars} étoiles sur 3`"><i v-for="n in 3" :key="n" :class="{ on: n <= result.stars }" :style="{ animationDelay: `${n * 0.18}s` }">★</i></div>
            <dl>
              <div><dt>Du premier coup</dt><dd>{{ result.firstTry }} / {{ result.total }}</dd></div>
              <div><dt>XP gagnés</dt><dd>+{{ result.xp }}</dd></div>
              <div><dt>Série</dt><dd>{{ store.streak }} j</dd></div>
            </dl>
            <p v-if="result.leveledUp" class="up">Niveau {{ store.level.level }} atteint !</p>
            <p v-else-if="result.stars < 3" class="soft">Rejoue quand tu veux pour décrocher les 3 étoiles.</p>
          </div>
          <button type="button" class="cta" @click="leave">Continuer</button>
        </template>

        <template v-else-if="step">
          <header class="top">
            <button type="button" class="close" aria-label="Quitter la leçon" @click="askLeave"><ion-icon :icon="close" aria-hidden="true" /></button>
            <span class="bar" role="progressbar" aria-label="Avancement" :aria-valuenow="Math.round(part * 100)"><i :style="{ transform: `scaleX(${part})` }" /></span>
            <span class="combo" :class="{ on: combo >= 3 }">{{ combo >= 3 ? `×${combo}` : '' }}</span>
          </header>

          <!-- Nouvelle lettre -->
          <div v-if="step.type === 'learn' && letter" :key="`l${index}`" class="center appear">
            <p class="kicker">Nouvelle lettre</p>
            <button type="button" class="big" lang="ar" :aria-label="voice ? `Écouter ${letter.name}` : letter.name" @click="say(letter.nameAr)">
              {{ letter.char }}
              <ion-icon v-if="voice" :icon="volumeHigh" aria-hidden="true" />
            </button>
            <h1>{{ letter.name }}</h1>
            <p class="soft">{{ letter.sound }}</p>
            <div class="forms" dir="rtl">
              <span v-for="f in letterForms(letter)" :key="f.label"><b lang="ar">{{ f.text }}</b><small>{{ f.label }}</small></span>
            </div>
            <p v-if="!letter.joins" class="tip">Cette lettre ne s’attache jamais à la suivante.</p>
            <button type="button" class="word" :disabled="!voice" @click="say(letter.word.ar)">
              <b lang="ar" dir="rtl">{{ letter.word.ar }}</b>
              <span>{{ letter.word.tr }} · <strong>{{ letter.word.fr }}</strong></span>
            </button>
          </div>

          <!-- Question -->
          <div v-else-if="question" :key="`q${index}`" class="center appear">
            <p class="kicker">{{ question.title }}</p>
            <button
              type="button"
              class="prompt"
              :class="{ ar: question.promptArabic }"
              :lang="question.promptArabic ? 'ar' : undefined"
              :disabled="!voice || !spoken"
              @click="say(spoken)"
            >
              {{ question.prompt }}
              <ion-icon v-if="voice && spoken" :icon="volumeHigh" aria-label="Écouter" />
            </button>
            <p v-if="question.hint" class="soft">{{ question.hint }}</p>
            <div class="choices">
              <button
                v-for="c in question.choices"
                :key="c"
                type="button"
                :class="{ ar: question.choicesArabic, good: picked && c === question.letter, bad: picked === c && c !== question.letter }"
                :lang="question.choicesArabic ? 'ar' : undefined"
                :aria-label="letterById(c)?.name"
                :disabled="!!picked"
                @click="pick(c)"
              >
                {{ question.choicesArabic ? letterById(c)?.char : letterById(c)?.name }}
              </button>
            </div>
          </div>

          <footer class="foot" :class="picked ? (right ? 'good' : 'bad') : ''" aria-live="polite">
            <p v-if="picked && letter">
              <strong>{{ right ? (combo >= 3 ? `Combo ×${combo} !` : 'Bravo !') : 'Presque !' }}</strong>
              <span v-if="!right">C’était <b lang="ar">{{ letter.char }}</b> ({{ letter.name }}). On la reverra tout à l’heure.</span>
            </p>
            <button v-if="step.type === 'learn' || picked" type="button" class="cta" @click="next">{{ step.type === 'learn' ? 'J’ai compris' : 'Continuer' }}</button>
          </footer>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { alertController, IonContent, IonIcon, IonPage } from '@ionic/vue';
import { close, volumeHigh } from 'ionicons/icons';
import CharacterSprite from '@/components/CharacterSprite.vue';
import Confetti from '@/components/Confetti.vue';
import { lessonById, letterById, letterForms } from '@/data/arabic';
import { isUnlocked, weakness, type Answer, type Outcome } from '@/game/arabic/progress';
import { buildDaily, buildLesson, makeQuestion, seeded, type Step } from '@/game/arabic/quiz';
import { buzz, playSfx } from '@/services/sfx';
import { arabicVoiceAvailable, speakArabic } from '@/services/speech';
import { useArabicStore } from '@/stores/arabic';
import { useAvatarStore } from '@/stores/avatar';

/** Une partie : leçon (`id`) ou quiz du jour (`id` = « jour »). Une question ratée revient à la fin. */
const props = defineProps<{ id: string }>();
const store = useArabicStore();
const avatar = useAvatarStore();
const router = useRouter();
const daily = props.id === 'jour';

const steps = ref<Step[]>([]);
const index = ref(0);
const picked = ref<string | null>(null);
const combo = ref(0);
const answers = ref<Answer[]>([]);
const result = ref<Outcome | null>(null);
const voice = ref(false);
/** Nombre de questions prévues au départ : au-delà, ce sont des reprises. */
let planned = 0;
let asked = 0;
let rng = Math.random as () => number;

const step = computed(() => steps.value[index.value]);
const question = computed(() => (step.value?.type === 'question' ? step.value.question : null));
const letter = computed(() => letterById(step.value?.type === 'learn' ? step.value.letter : question.value?.letter ?? ''));
const right = computed(() => picked.value === question.value?.letter);
const part = computed(() => (index.value + (picked.value ? 1 : 0)) / Math.max(1, steps.value.length));
// On ne lit pas la réponse à voix haute quand la question est justement de nommer la lettre.
const spoken = computed(() => {
  if (question.value?.kind === 'find') return letter.value?.nameAr ?? '';
  if (question.value?.kind === 'word') return letter.value?.word.ar ?? '';
  return '';
});

function say(text: string) {
  if (voice.value && text) void speakArabic(text);
}

function pick(c: string) {
  if (picked.value || !question.value) return;
  picked.value = c;
  const ok = right.value;
  if (asked++ < planned) answers.value.push({ letter: question.value.letter, ok });
  combo.value = ok ? combo.value + 1 : 0;
  playSfx(ok ? 'good' : 'bad');
  buzz(ok ? 15 : [30, 40, 30]);
  if (!ok) steps.value.push({ type: 'question', question: makeQuestion(question.value.letter, question.value.kind, store.known, rng) });
}

async function next() {
  if (index.value < steps.value.length - 1) {
    picked.value = null;
    index.value++;
    if (step.value.type === 'learn') say(letter.value?.nameAr ?? '');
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
  if (!avatar.loaded) void avatar.load();
  const lesson = lessonById(props.id);
  if (daily ? !store.known.length : !lesson || !isUnlocked(store.data, props.id)) return leave();
  // Même quiz toute la journée ; un nouvel entraînement ou une leçon change à chaque fois.
  rng = seeded(daily && !store.dailyDone ? `jour-${store.today}` : `${props.id}-${Date.now()}`);
  steps.value = daily
    ? buildDaily(store.known, (id) => weakness(store.data, id), rng).map((q) => ({ type: 'question', question: q }))
    : buildLesson(lesson!, rng);
  planned = steps.value.filter((s) => s.type === 'question').length;
  voice.value = await arabicVoiceAvailable();
  if (index.value === 0 && step.value?.type === 'learn') say(letter.value?.nameAr ?? '');
});
</script>

<style scoped>
.game {
  box-sizing: border-box;
  min-height: 100%;
  max-width: 560px;
  margin: 0 auto;
  padding: calc(env(safe-area-inset-top) + 12px) 16px calc(env(safe-area-inset-bottom) + 16px);
  display: flex;
  flex-direction: column;
}
.top {
  display: flex;
  align-items: center;
  gap: 10px;
}
.close {
  width: 44px;
  height: 44px;
  background: none;
  color: var(--iman-text-soft);
  font-size: 28px;
}
.bar {
  flex: 1;
  height: 14px;
  border-radius: 7px;
  background: var(--iman-card);
  overflow: hidden;
}
.bar i {
  display: block;
  height: 100%;
  border-radius: 7px;
  background: var(--iman-emerald);
  transform-origin: left;
  transition: transform 0.3s ease-out;
}
.combo {
  min-width: 34px;
  font-weight: 800;
  color: #ff9d3c;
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
}
.kicker {
  font-size: 18px;
  font-weight: 700;
}
.soft {
  color: var(--iman-text-soft);
}
.big,
.prompt {
  position: relative;
  display: grid;
  place-items: center;
  color: inherit;
}
.big {
  width: 172px;
  height: 172px;
  padding-bottom: 18px;
  border: 3px solid var(--iman-gold);
  border-radius: 36px;
  background: var(--iman-card);
  font-size: 96px;
  line-height: 1.2;
}
.prompt {
  min-width: 150px;
  min-height: 112px;
  padding: 8px 26px;
  border-radius: 26px;
  background: var(--iman-card);
  font-size: 40px;
  font-weight: 800;
  opacity: 1;
}
.prompt.ar {
  font-size: 66px;
  font-weight: 500;
  line-height: 1.4;
}
.big ion-icon,
.prompt ion-icon {
  position: absolute;
  right: 10px;
  bottom: 10px;
  font-size: 20px;
  color: var(--iman-gold);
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
  padding: 6px 0 8px;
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
  font-size: 13px;
  color: var(--iman-gold);
}
.word {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 6px 18px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.07);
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
  min-height: 84px;
  border: 2px solid rgba(255, 255, 255, 0.14);
  border-radius: 20px;
  background: var(--iman-card);
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.4);
  color: inherit;
  font-size: 22px;
  font-weight: 700;
}
.choices button.ar {
  font-size: 44px;
  font-weight: 500;
}
.choices button:active:not(:disabled) {
  transform: translateY(4px);
}
.choices .good {
  border-color: #3ddc84;
  background: #17633c;
}
.choices .bad {
  border-color: #ff8a7a;
  background: #6d2a26;
  animation: shake 0.3s;
}
.foot {
  position: sticky;
  bottom: calc(env(safe-area-inset-bottom) + 10px);
  min-height: 124px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 10px;
}
.foot p {
  margin: 0;
  padding: 10px 14px;
  border-radius: 14px;
  display: flex;
  flex-direction: column;
}
.foot.good p {
  background: #17633c;
}
.foot.bad p {
  background: #6d2a26;
}
.foot b {
  font-size: 20px;
}
.cta {
  width: 100%;
  min-height: 54px;
  border-radius: 18px;
  background: var(--iman-gold);
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.4);
  color: #06100e;
  font-size: 17px;
  font-weight: 800;
}
.cta:active {
  transform: translateY(3px);
}
.stars i {
  display: inline-block;
  font-style: normal;
  font-size: 52px;
  line-height: 1;
  color: rgba(255, 255, 255, 0.18);
}
.stars i.on {
  color: var(--iman-gold);
  animation: pop 0.4s backwards;
}
dl {
  display: flex;
  gap: 10px;
  margin: 6px 0;
}
dl div {
  min-width: 88px;
  padding: 10px;
  border-radius: 14px;
  background: var(--iman-card);
}
dt {
  font-size: 11px;
  color: var(--iman-text-soft);
}
dd {
  margin: 2px 0 0;
  font-size: 18px;
  font-weight: 800;
}
.up {
  font-weight: 800;
  color: var(--iman-gold);
}
.appear {
  animation: appear 0.22s ease-out;
}
@media (max-height: 680px) {
  .foot {
    min-height: 60px;
  }
  .big {
    width: 130px;
    height: 130px;
    font-size: 72px;
  }
  .center {
    gap: 8px;
    padding: 6px 0;
  }
  .choices button {
    min-height: 68px;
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
