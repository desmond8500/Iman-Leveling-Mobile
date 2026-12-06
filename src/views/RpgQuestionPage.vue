<template>
  <ion-page>
    <ion-header>
      <ion-toolbar class="gba-toolbar">
        <ion-buttons slot="start">
          <ion-back-button :default-href="found ? `/tabs/rpg/place/${found.place.id}` : '/tabs/rpg'" text="" />
        </ion-buttons>
        <ion-title>{{ found?.encounter.who ?? 'Rencontre' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="scene-content game-screen" :fullscreen="true">
      <p v-if="found && !playable" class="warn">Ce lieu est verrouillé : termine d'abord le lieu précédent.</p>
      <p v-else-if="!found" class="warn">Rencontre introuvable.</p>

      <template v-else-if="found">
        <Confetti v-if="celebrate" />
        <DialogueBox :key="solved ? 'ok' : 'q'" :name="found.encounter.who" :text="dialogue" :portrait="found.encounter.emoji" :look="npcLook(found.encounter.id)" :terrain="found.place.terrain" :place-id="found.place.id">
          <template v-if="solved">
            <small v-if="found.encounter.lesson.source" class="source">{{ found.encounter.lesson.source }}</small>
            <router-link class="choice go" :to="`/tabs/rpg/place/${found.place.id}`">Continuer</router-link>
          </template>
          <template v-else>
            <button v-for="c in choices" :key="c.id" type="button" class="choice" @click="onChoose(c.id)">{{ c.text }}</button>
          </template>
        </DialogueBox>
      </template>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { buzz, playSfx } from '@/services/sfx';
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/vue';
import Confetti from '@/components/Confetti.vue';
import DialogueBox from '@/components/DialogueBox.vue';
import { npcLook } from '@/data/sprites';
import { useRpgStore } from '@/stores/rpg';
import { findEncounter, shuffledChoices } from '@/utils/rpg';

const props = defineProps<{ id: string }>();
const store = useRpgStore();
const router = useRouter();

const found = computed(() => findEncounter(store.places, props.id));
const playable = computed(() => store.playable(props.id));
const solved = computed(() => store.cleared(props.id));
const choices = computed(() => (found.value ? shuffledChoices(found.value.encounter, store.mistakesOf(props.id)) : []));
const correctText = computed(() => found.value?.encounter.choices.find((c) => c.id === found.value?.encounter.correct)?.text ?? '');

/** Avant la réponse : la question. Après : la bonne réponse et la leçon. */
const dialogue = computed(() => {
  if (!found.value) return '';
  return solved.value ? `✓ ${correctText.value}\n\n${found.value.encounter.lesson.text}` : found.value.encounter.prompt;
});

/** Les confettis ne partent qu'à la réponse juste, pas en revenant sur une rencontre déjà réussie. */
const celebrate = ref(false);

function onChoose(choiceId: string) {
  const result = store.answer(props.id, choiceId);
  if (result === true) {
    celebrate.value = true;
    playSfx('good');
    buzz(60);
    setTimeout(() => (celebrate.value = false), 3000);
  }
  // Mauvaise réponse : on est redirigé vers la leçon, puis on retente.
  if (result === false) {
    playSfx('bad');
    buzz([40, 40, 40]);
  }
  if (result === false) void router.push(`/tabs/rpg/lesson/${props.id}`);
}

onMounted(() => {
  if (!store.loaded) void store.load();
});
</script>

<style scoped>
.scene-content {
  --background: var(--gba-emerald-dark);
}
.warn {
  padding: 16px;
  color: var(--gba-gold);
  font-family: var(--gba-font);
  font-weight: 700;
}
/* Choix de réponse : boîtes claires à double liseré, curseur ▶ sur le choix pointé */
.choice {
  display: block;
  width: 100%;
  box-sizing: border-box;
  padding: 11px 14px;
  border: 3px solid var(--gba-frame-dark);
  border-radius: 10px;
  background: var(--gba-paper);
  box-shadow: inset 0 0 0 2px var(--gba-frame-light), 0 3px 0 rgba(0, 0, 0, 0.35);
  color: var(--gba-ink);
  font-family: var(--gba-font);
  font-size: 15px;
  font-weight: 700;
  text-align: left;
  text-decoration: none;
  text-shadow: 1px 1px 0 var(--gba-ink-shadow);
}
.choice::before {
  content: '▶ ';
  visibility: hidden;
}
.choice:hover::before,
.choice:active::before,
.choice:focus-visible::before {
  visibility: visible;
}
.choice:active,
.choice:focus-visible {
  background: #e8f8f0;
  transform: translateY(2px);
  box-shadow: inset 0 0 0 2px var(--gba-frame-light), 0 1px 0 rgba(0, 0, 0, 0.35);
}
.go {
  text-align: center;
  text-transform: uppercase;
}
.source {
  align-self: flex-start;
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(248, 248, 240, 0.92);
  color: #505058;
  font-size: 11px;
}
</style>
