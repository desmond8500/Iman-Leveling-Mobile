<template>
  <ion-page>
    <ion-content class="plan-content game-screen" :fullscreen="true" :scroll-y="false">
      <div class="plan">
        <svg class="map" :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Maison familiale, plan du rez-de-chaussée">
          <image :href="planArt" x="0" y="0" :width="W" :height="H" />
          <rect v-if="nightTint" x="0" y="0" :width="W" :height="H" class="night" />

          <!-- Pièces : on les touche pour voir qui s'y trouve -->
          <rect
            v-for="r in ROOMS"
            :key="r.id"
            :x="r.area.x"
            :y="r.area.y"
            :width="r.area.w"
            :height="r.area.h"
            rx="14"
            class="room"
            :class="{ picked: picked === r.id }"
            role="button"
            tabindex="0"
            :aria-label="r.label"
            @click="pick(r.id)"
            @keydown.enter.prevent="pick(r.id)"
          />
          <!-- Légende « Plan – RDC » : chaque ligne mène aussi à sa pièce -->
          <rect
            v-for="(r, i) in LEGEND"
            :key="`leg-${r}`"
            x="1300"
            :y="146 + i * 35.8"
            width="220"
            height="34"
            rx="6"
            class="legend-row"
            :class="{ picked: picked === r }"
            @click="pick(r)"
          />

          <!-- Membres de la famille dans leur pièce -->
          <g v-for="m in members" :key="m.id" class="member" :class="{ done: store.cleared(m.id) }" @click="pick(m.room)">
            <circle :cx="m.at.x" :cy="m.at.y" r="34" class="m-ring" />
            <foreignObject :x="m.at.x - 30" :y="m.at.y - 30" width="60" height="60">
              <div class="m-face"><CharacterSprite :id="npcSprite(m.id)" portrait :size="60" /></div>
            </foreignObject>
            <g :transform="`translate(${m.at.x + 28} ${m.at.y - 28})`">
              <circle r="15" class="m-badge" />
              <text y="6" class="m-badge-text">{{ store.cleared(m.id) ? '✓' : '!' }}</text>
            </g>
          </g>
        </svg>

        <GameTopBar class="hud-top" />

        <nav class="nav">
          <router-link to="/tabs/rpg" class="nav-btn" aria-label="Retour à la Ville Lumière">
            <ion-icon :icon="mapOutline" aria-hidden="true" /><span>Ville</span>
          </router-link>
          <router-link to="/tabs/rpg/maison" class="nav-btn" aria-label="Devant la maison">
            <ion-icon :icon="homeOutline" aria-hidden="true" /><span>Dehors</span>
          </router-link>
        </nav>

        <!-- Fiche de la pièce choisie -->
        <section v-if="room" class="card" :aria-label="room.label">
          <button type="button" class="card-close" aria-label="Fermer" @click="picked = ''">
            <ion-icon :icon="closeIcon" />
          </button>
          <h2>{{ room.label }}</h2>
          <template v-if="person">
            <div class="who">
              <span class="face"><CharacterSprite :id="npcSprite(person.id)" portrait :size="52" /></span>
              <span>
                <strong>{{ person.who }}</strong>
                <small>{{ person.topic }}</small>
              </span>
            </div>
            <button type="button" class="go" @click="talk(person.id)">
              <ion-icon :icon="store.cleared(person.id) ? refresh : chatbubbles" aria-hidden="true" />
              <span>{{ store.cleared(person.id) ? 'Revoir la leçon' : 'Parler' }}</span>
            </button>
          </template>
          <p v-else class="text">{{ room.text }}</p>
          <button v-if="room.id === 'entree'" type="button" class="go" @click="router.push('/tabs/rpg/maison')">
            <ion-icon :icon="exitOutline" aria-hidden="true" /><span>Sortir</span>
          </button>
        </section>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chatbubbles, close as closeIcon, exitOutline, homeOutline, mapOutline, refresh } from 'ionicons/icons';
import CharacterSprite from '@/components/CharacterSprite.vue';
import GameTopBar from '@/components/game/GameTopBar.vue';
import { useCityClock } from '@/composables/useCityClock';
import { HOUSE_ROOMS as ROOMS, PLAN_H as H, PLAN_LEGEND as LEGEND, PLAN_W as W, planArt as planImage, ROOM_OF } from '@/data/maison';
import { npcSprite } from '@/data/npcs';
import { playSfx } from '@/services/sfx';
import { useRpgStore } from '@/stores/rpg';

/** Intérieur de la maison vu de dessus : chaque personne de la famille attend dans sa pièce. */
const store = useRpgStore();
const router = useRouter();
const { background: moment } = useCityClock();
const planArt = planImage();
const nightTint = computed(() => moment.value === 'nuit');

const picked = ref('');
const room = computed(() => ROOMS.find((r) => r.id === picked.value));

const house = computed(() => store.places.find((p) => p.id === 'maison'));
const members = computed(() =>
  (house.value?.encounters ?? []).flatMap((e) => {
    const r = ROOMS.find((x) => x.id === ROOM_OF[e.id]);
    return r ? [{ id: e.id, who: e.who, topic: e.topic, room: r.id, at: r.seat }] : [];
  }),
);
const person = computed(() => members.value.find((m) => m.room === picked.value));

onMounted(() => {
  if (!store.loaded) void store.load();
});

function pick(id: string) {
  playSfx('tap');
  picked.value = picked.value === id ? '' : id;
}
function talk(id: string) {
  playSfx('select');
  void router.push(`/tabs/rpg/q/${id}`);
}
</script>

<style scoped>
.plan-content {
  --background: #3f7a34;
}
.plan {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
}
.map {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.night {
  fill: #0b1438;
  opacity: 0.35;
  mix-blend-mode: multiply;
  pointer-events: none;
}
.room {
  fill: transparent;
  cursor: pointer;
  outline: none;
}
.room:hover,
.room:focus-visible,
.room.picked {
  fill: rgba(255, 226, 122, 0.22);
  stroke: #ffe27a;
  stroke-width: 5;
}
.legend-row {
  fill: transparent;
  cursor: pointer;
}
.legend-row:hover,
.legend-row.picked {
  fill: rgba(255, 201, 74, 0.3);
}
.member {
  cursor: pointer;
}
.m-ring {
  fill: #ffffff;
  stroke: #1a5156;
  stroke-width: 5;
  filter: drop-shadow(0 4px 3px rgba(0, 0, 0, 0.35));
}
.m-face {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  overflow: hidden;
  background: #e9fbff;
}
.m-badge {
  fill: #f4b712;
  stroke: #3b2a08;
  stroke-width: 3;
}
.member.done .m-badge {
  fill: #3fbf55;
  stroke: #0f4d25;
}
.m-badge-text {
  fill: #2b1d02;
  font-size: 18px;
  font-weight: 900;
  text-anchor: middle;
}
.member.done .m-badge-text {
  fill: #ffffff;
}
.member:not(.done) .m-badge {
  animation: bob 1.4s ease-in-out infinite;
  transform-box: fill-box;
  transform-origin: center;
}
@keyframes bob {
  50% {
    transform: scale(1.18);
  }
}
:global(html.game-still) .member .m-badge {
  animation: none;
}

.hud-top {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 8px);
  left: 8px;
  right: 8px;
  z-index: 3;
  pointer-events: none;
}
.hud-top :deep(a) {
  pointer-events: auto;
}
.nav {
  position: absolute;
  left: 10px;
  bottom: calc(env(safe-area-inset-bottom) + 10px);
  z-index: 3;
  display: flex;
  gap: 8px;
}
.nav-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 2px solid #e9f3ef;
  border-radius: 999px;
  outline: 2px solid #0d3134;
  background: #1a5156;
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.35);
  color: #ffffff;
  font-size: 14px;
  font-weight: 800;
  text-decoration: none;
}
.nav-btn ion-icon {
  font-size: 18px;
}
.card {
  position: absolute;
  right: 10px;
  bottom: calc(env(safe-area-inset-bottom) + 10px);
  z-index: 4;
  width: min(320px, calc(100% - 20px));
  padding: 12px 14px;
  border: 3px solid #c9a95a;
  border-radius: 16px;
  outline: 2px solid #5b4521;
  background: linear-gradient(180deg, #fff9e6, #f7ecc8);
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.3);
  color: #2b2414;
}
.card h2 {
  margin: 0 36px 8px 0;
  font-size: 19px;
  font-weight: 900;
}
.card-close {
  position: absolute;
  top: 8px;
  right: 8px;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: 50%;
  background: #1a5156;
  color: #ffffff;
  font-size: 18px;
}
.who {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.who strong {
  display: block;
  font-size: 16px;
}
.who small {
  color: #5a4c2c;
  font-size: 13px;
  font-weight: 700;
}
.face {
  flex: none;
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border: 3px solid #ffffff;
  border-radius: 50%;
  outline: 2px solid #1a5156;
  background: #e9fbff;
  overflow: hidden;
}
.text {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.4;
}
.go {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  margin-top: 6px;
  padding: 9px 14px;
  border: 3px solid #fff3c4;
  border-radius: 999px;
  outline: 2px solid #5b4521;
  background: linear-gradient(180deg, #ffd65a, #f0a81a);
  box-shadow: 0 4px 0 #8a5a12;
  color: #3b2506;
  font: inherit;
  font-size: 17px;
  font-weight: 900;
}
.go:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 #8a5a12;
}
@media (max-height: 560px) {
  .card {
    padding: 8px 10px;
  }
  .card h2 {
    font-size: 16px;
  }
  .nav-btn {
    padding: 6px 10px;
    font-size: 12px;
  }
}
</style>
