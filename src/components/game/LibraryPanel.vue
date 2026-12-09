<template>
  <section class="lib" role="dialog" aria-label="Bibliothèque du Savoir">
    <header class="lib-head">
      <ion-icon :icon="libraryIcon" aria-hidden="true" />
      <h2>Bibliothèque du Savoir</h2>
      <button type="button" class="x" aria-label="Fermer" @click="emit('close')"><img :src="uiArt('icone-fermer')" alt="" /></button>
    </header>

    <div class="lib-body">
      <nav class="shelves" role="tablist" aria-label="Rayons">
        <button
          v-for="s in LIBRARY_SHELVES"
          :key="s.id"
          type="button"
          role="tab"
          class="shelf"
          :class="{ on: shelf.id === s.id }"
          :aria-selected="shelf.id === s.id"
          @click="pick(s.id)"
        >
          <i class="dot" aria-hidden="true" />
          <span>{{ s.title }}</span>
        </button>
      </nav>

      <article class="card" role="tabpanel" :aria-label="shelf.title">
        <div class="art" :class="shelf.id" :style="{ backgroundImage: `url(${resolveArt(uiArt(`cadre-${FRAMES[shelf.id] ?? 'vert'}`))})` }" aria-hidden="true">
          <img v-if="shelf.id === 'coran'" :src="quranArt" alt="" />
          <ion-icon v-else :icon="ICONS[shelf.icon]" />
        </div>
        <div class="info">
          <h3>{{ shelf.title }}</h3>
          <p>{{ shelf.text }}</p>

          <template v-if="shelf.id === 'actions'">
            <ul v-if="lessons.length" class="lessons">
              <li v-for="l in lessons" :key="l.id">
                <router-link :to="`/tabs/rpg/lesson/${l.id}`">{{ l.emoji }} {{ l.topic }}</router-link>
              </li>
            </ul>
            <p v-else class="empty">Réussis une rencontre dans un lieu pour débloquer sa leçon ici.</p>
          </template>
          <div v-else class="links">
            <router-link v-if="shelf.to" class="read" :to="shelf.to">Lire plus…</router-link>
            <router-link v-if="shelf.more" class="read alt" :to="shelf.more.to">{{ shelf.more.label }}</router-link>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { IonIcon } from '@ionic/vue';
import { book, chatbubbles, heart, library as libraryIcon, person, star, business } from 'ionicons/icons';
import { LIBRARY_SHELVES, type LibraryShelf } from '@/data/library';
import { uiArt } from '@/data/ui';
import { resolveArt } from '@/services/artOverrides';
import { playSfx } from '@/services/sfx';
import { useRpgStore } from '@/stores/rpg';
import quranArt from '@/assets/library-quran.webp';

/** Bibliothèque du Savoir : les rayons de connaissances de l'application, et les leçons du parcours. */
const props = withDefaults(defineProps<{ initial?: string }>(), { initial: 'coran' });
const emit = defineEmits<{ close: [] }>();

const ICONS: Record<LibraryShelf['icon'], string> = { book, chat: chatbubbles, person, columns: business, heart, star };
/** Cadre coloré de la planche pour chaque rayon. */
const FRAMES: Record<string, string> = { coran: 'vert', prophetes: 'violet', hadiths: 'or', actions: 'rose', piliers: 'bleu', noms: 'turquoise' };
const store = useRpgStore();
const current = ref(props.initial);
watch(
  () => props.initial,
  (v) => (current.value = v),
);
const shelf = computed(() => LIBRARY_SHELVES.find((s) => s.id === current.value) ?? LIBRARY_SHELVES[0]);

const lessons = computed(() =>
  store.places.flatMap((p) => p.encounters.filter((e) => store.cleared(e.id)).map((e) => ({ id: e.id, topic: e.topic, emoji: e.emoji }))),
);

function pick(id: string) {
  current.value = id;
  playSfx('tap');
}
</script>

<style scoped>
.lib {
  --ink: #10372a;
  --green: #1f8a4c;
  display: flex;
  flex-direction: column;
  max-height: 100%;
  border: 4px solid var(--green);
  border-radius: 20px;
  background: #fbf8ee;
  box-shadow:
    0 6px 0 #146238,
    0 12px 28px rgba(0, 0, 0, 0.4);
  overflow: hidden;
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
  color: var(--ink);
  animation: rise 0.25s ease-out both;
}
.lib-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 8px 8px 14px;
  background: linear-gradient(180deg, #1d8a50, #11643a);
  color: #ffffff;
}
.lib-head > ion-icon {
  font-size: 28px;
}
.lib-head h2 {
  flex: 1;
  margin: 0;
  font-size: 20px;
}
.x {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  background: none;
}
.x img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.lib-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px;
  overflow-y: auto;
}
.shelves {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}
.shelf {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 2px solid #e1e6ec;
  border-radius: 10px;
  background: #eef2f7;
  color: #2a3a4a;
  font: inherit;
  font-size: 13px;
  font-weight: 800;
  white-space: nowrap;
}
.shelf.on {
  border-color: #f2cf5b;
  background: #fffbe9;
  color: var(--ink);
}
.dot {
  width: 12px;
  height: 12px;
  border: 3px solid #9aa9b8;
  border-radius: 50%;
}
.shelf.on .dot {
  border-color: #1f9a4a;
  background: #1f9a4a;
}
.card {
  display: flex;
  gap: 12px;
}
.art {
  flex: none;
  display: grid;
  place-items: center;
  width: 110px;
  height: 124px;
  background: center / 100% 100% no-repeat;
  overflow: hidden;
  font-size: 54px;
  color: #ffffff;
  filter: drop-shadow(0 3px 3px rgba(0, 0, 0, 0.25));
}
.art ion-icon {
  margin-bottom: 22%;
  filter: drop-shadow(0 2px 0 rgba(0, 0, 0, 0.35));
}
.art img {
  width: 76%;
  height: auto;
  margin-bottom: 14%;
  border-radius: 10px;
}
.info {
  flex: 1;
  min-width: 0;
}
.info h3 {
  margin: 0 0 4px;
  font-size: 20px;
}
.info p {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.4;
}
.links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}
.read {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 42px;
  padding: 0 20px;
  border: 2px solid #0f5a33;
  border-radius: 14px;
  background: linear-gradient(180deg, #34b062, #1d7f45);
  box-shadow: 0 3px 0 #0f4a2a;
  color: #ffffff;
  font-size: 16px;
  font-weight: 800;
  text-decoration: none;
}
.read.alt {
  border-color: #c9d2dc;
  background: linear-gradient(180deg, #ffffff, #e4eaf0);
  box-shadow: 0 3px 0 #a9b4c0;
  color: #2a3a4a;
}
.lessons {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}
.lessons a {
  display: block;
  padding: 6px 10px;
  border-radius: 8px;
  background: #ffffff;
  color: var(--ink);
  font-size: 13px;
  font-weight: 800;
  text-decoration: none;
}
.empty {
  margin-top: 8px !important;
  color: #5a6a60;
}

/* Grand écran : rayons à gauche, fiche à droite, comme la maquette */
@media (min-width: 720px) {
  .lib-body {
    flex-direction: row;
    padding: 14px;
  }
  .shelves {
    flex: 0 0 200px;
    flex-direction: column;
    overflow: visible;
  }
  .shelf {
    font-size: 15px;
  }
  .art {
    width: 150px;
    height: 170px;
  }
}

@keyframes rise {
  from {
    transform: translateY(16px);
    opacity: 0;
  }
}
</style>
