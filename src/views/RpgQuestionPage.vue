<template>
  <ion-page>
    <ion-content class="scene-content game-screen" :fullscreen="true" :scroll-y="false">
      <div class="stage">
        <p v-if="found && !playable" class="warn">Ce lieu est verrouillé : termine d'abord le lieu précédent.</p>
        <p v-else-if="!found" class="warn">Rencontre introuvable.</p>

        <template v-else-if="found">
          <GameDialogue
            :key="solved ? 'ok' : 'q'"
            :name="found.encounter.who"
            :sprite="npcSprite(found.encounter.id)"
            :player="avatar.id"
            :text="dialogue"
            :choices="dialogueChoices"
            :mood="solved ? 'happy' : 'neutral'"
            :background="background"
            @choose="onChoose"
          >
            <template #extra>
              <small v-if="solved && found.encounter.lesson.source" class="source">{{ found.encounter.lesson.source }}</small>
            </template>
          </GameDialogue>
          <GameTopBar class="top" />
          <Confetti v-if="celebrate" />
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonPage } from '@ionic/vue';
import Confetti from '@/components/Confetti.vue';
import GameDialogue from '@/components/game/GameDialogue.vue';
import type { DialogueChoice } from '@/utils/dialogue';
import GameTopBar from '@/components/game/GameTopBar.vue';
import { useCityClock } from '@/composables/useCityClock';
import { buildingOfPlace, sceneOf } from '@/data/hub';
import { roomOf } from '@/data/maison';
import { npcSprite } from '@/data/npcs';
import { buzz, playSfx } from '@/services/sfx';
import { useAvatarStore } from '@/stores/avatar';
import { useRpgStore } from '@/stores/rpg';
import { findEncounter, shuffledChoices } from '@/utils/rpg';

/** Une rencontre du parcours : le PNJ pose sa question, le joueur choisit sa réponse. */
const props = defineProps<{ id: string }>();
const store = useRpgStore();
const avatar = useAvatarStore();
const router = useRouter();

const found = computed(() => findEncounter(store.places, props.id));
const playable = computed(() => store.playable(props.id));
const solved = computed(() => store.cleared(props.id));
const choices = computed(() => (found.value ? shuffledChoices(found.value.encounter, store.mistakesOf(props.id)) : []));
const correctText = computed(() => found.value?.encounter.choices.find((c) => c.id === found.value?.encounter.correct)?.text ?? '');
/** Décor : la pièce de la maison où l'on parle, sinon la ville devant le bâtiment du lieu, au moment de la journée. */
const { background: moment } = useCityClock();
const background = computed(
  () => roomOf(props.id) ?? sceneOf(buildingOfPlace(found.value?.place.id ?? '')?.id ?? 'mosquee', moment.value),
);

/** Avant la réponse : la question. Après : la bonne réponse et la leçon. */
const dialogue = computed(() => {
  if (!found.value) return '';
  return solved.value ? `✓ ${correctText.value}\n\n${found.value.encounter.lesson.text}` : found.value.encounter.prompt;
});

const dialogueChoices = computed<DialogueChoice[]>(() =>
  solved.value
    ? [{ id: 'continue', label: 'Continuer' }]
    : [...choices.value.map((c) => ({ id: `a:${c.id}`, label: c.text })), { id: 'later', label: 'Je reviendrai plus tard', muted: true }],
);

/** Les confettis ne partent qu'à la réponse juste, pas en revenant sur une rencontre déjà réussie. */
const celebrate = ref(false);
const backToPlace = () =>
  router.push(!found.value ? '/tabs/rpg' : found.value.place.id === 'maison' ? '/tabs/rpg/maison/plan' : `/tabs/rpg/place/${found.value.place.id}`);

function onChoose(id: string) {
  if (id === 'continue' || id === 'later') {
    void backToPlace();
    return;
  }
  const result = store.answer(props.id, id.slice(2));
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
    void router.push(`/tabs/rpg/lesson/${props.id}`);
  }
}

onMounted(() => {
  if (!store.loaded) void store.load();
  if (!avatar.loaded) void avatar.load();
});
</script>

<style scoped>
.scene-content {
  --background: #0f3a31;
}
.stage {
  position: relative;
  height: 100%;
  overflow: hidden;
}
.top {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 8px);
  left: 8px;
  right: 8px;
  z-index: 6;
}
.warn {
  padding: 16px;
  color: #ffd84a;
  font-weight: 700;
}
.source {
  display: block;
  margin-top: 6px;
  color: #4c6a58;
  font-size: 12px;
  font-weight: 800;
}
</style>
