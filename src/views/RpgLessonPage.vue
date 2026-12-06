<template>
  <ion-page>
    <ion-header>
      <ion-toolbar class="gba-toolbar">
        <ion-buttons slot="start">
          <ion-back-button :default-href="`/tabs/rpg/q/${id}`" text="" />
        </ion-buttons>
        <ion-title>Apprendre</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="scene-content game-screen" :fullscreen="true">
      <p v-if="!found" class="warn">Leçon introuvable.</p>
      <DialogueBox v-else name="Leçon" :text="dialogue" portrait="📖" :terrain="found.place.terrain" :place-id="found.place.id">
        <small v-if="found.encounter.lesson.source" class="source">{{ found.encounter.lesson.source }}</small>
        <router-link class="choice" :to="`/tabs/rpg/q/${found.encounter.id}`" replace>Réessayer</router-link>
      </DialogueBox>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/vue';
import DialogueBox from '@/components/DialogueBox.vue';
import { useRpgStore } from '@/stores/rpg';
import { findEncounter } from '@/utils/rpg';

const props = defineProps<{ id: string }>();
const store = useRpgStore();

const found = computed(() => findEncounter(store.places, props.id));
const correctText = computed(() => found.value?.encounter.choices.find((c) => c.id === found.value?.encounter.correct)?.text ?? '');
const dialogue = computed(() =>
  found.value ? `Ce n'était pas la bonne réponse.\n\nLa bonne réponse : ${correctText.value}\n\n${found.value.encounter.lesson.text}` : '',
);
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
  text-align: center;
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
