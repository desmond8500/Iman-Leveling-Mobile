<template>
  <ion-page>
    <ion-content class="mq-content game-screen" :fullscreen="true">
      <div class="mq">
        <header class="top">
          <button type="button" class="icon-btn" aria-label="Retour" @click="close">
            <ion-icon :icon="arrowBack" aria-hidden="true" />
          </button>
          <div class="title">
            <h1>Maquettes du parcours</h1>
            <p>{{ store.progress.done }} / {{ store.progress.total }} écrans intégrés · {{ store.progress.withMaquette }} avec maquette</p>
          </div>
          <button type="button" class="icon-btn" aria-label="Exporter les maquettes" :disabled="busy" @click="exportAll">
            <ion-icon :icon="downloadOutline" aria-hidden="true" />
          </button>
          <label class="icon-btn" aria-label="Importer des maquettes">
            <ion-icon :icon="cloudUploadOutline" aria-hidden="true" />
            <input type="file" accept="application/json,.json" hidden @change="importAll" />
          </label>
        </header>

        <div class="bar" role="progressbar" :aria-valuenow="store.progress.percent" aria-valuemin="0" aria-valuemax="100">
          <span class="bar-done" :style="{ width: `${pct(store.progress.done)}%` }" />
          <span class="bar-wip" :style="{ width: `${pct(store.progress.inProgress)}%` }" />
        </div>

        <nav class="filters" aria-label="Filtrer les écrans">
          <button v-for="f in FILTERS" :key="f.v" type="button" :class="{ on: filter === f.v }" @click="filter = f.v">
            {{ f.label }} <small>{{ count(f.v) }}</small>
          </button>
        </nav>

        <p v-if="message" class="message" role="status">{{ message }}</p>

        <ul class="grid">
          <li v-for="s in shown" :key="s.id" class="card" :class="[store.screen(s.id).status, { open: selected === s.id }]">
            <button type="button" class="thumb" :aria-label="`Voir les maquettes : ${s.label}`" @click="select(s.id)">
              <img v-if="cover(s.id)" :src="cover(s.id)" alt="" loading="lazy" />
              <span v-else class="empty"><ion-icon :icon="imageOutline" aria-hidden="true" />Aucune maquette</span>
              <span v-if="store.maquettes(s.id).length > 1" class="count">{{ store.maquettes(s.id).length }}</span>
            </button>
            <div class="info">
              <strong>{{ s.label }}</strong>
              <small>{{ s.hint }}</small>
            </div>
            <div class="row">
              <button type="button" class="chip" :class="store.screen(s.id).status" title="Changer le statut" @click="store.cycleStatus(s.id)">
                {{ statusLabel(store.screen(s.id).status) }}
              </button>
              <label class="mini" :aria-label="`Ajouter une maquette : ${s.label}`">
                <ion-icon :icon="addOutline" aria-hidden="true" />
                <input type="file" accept="image/*" multiple hidden @change="(e) => addFiles(s.id, e)" />
              </label>
              <button v-if="s.open" type="button" class="mini" :aria-label="`Ouvrir l’écran : ${s.label}`" @click="openScreen(s.id)">
                <ion-icon :icon="playOutline" aria-hidden="true" />
              </button>
            </div>

            <section v-if="selected === s.id" class="detail">
              <div class="seg" role="radiogroup" aria-label="Statut">
                <button
                  v-for="st in MAQUETTE_STATUSES"
                  :key="st.v"
                  type="button"
                  role="radio"
                  :aria-checked="store.screen(s.id).status === st.v"
                  :class="{ on: store.screen(s.id).status === st.v }"
                  @click="store.setStatus(s.id, st.v)"
                >
                  {{ st.label }}
                </button>
              </div>

              <ul v-if="store.maquettes(s.id).length" class="shots">
                <li v-for="(m, i) in store.maquettes(s.id)" :key="m.id" class="shot">
                  <button type="button" class="shot-img" :aria-label="`Agrandir ${m.name}`" @click="view(s.id, i)">
                    <img :src="m.url" alt="" loading="lazy" />
                  </button>
                  <div class="shot-meta">
                    <input
                      v-if="m.source === 'appareil'"
                      class="name"
                      :value="m.name"
                      aria-label="Nom de la maquette"
                      @change="(e) => store.renameImage(s.id, m.id, (e.target as HTMLInputElement).value)"
                    />
                    <span v-else class="name">{{ m.name }}</span>
                    <small class="src">{{ m.source === 'depot' ? 'Dépôt' : 'Appareil' }}</small>
                  </div>
                  <div class="shot-actions">
                    <button type="button" class="mini on" aria-label="Comparer sur l’écran" title="Comparer sur l’écran" @click="compare(s.id, m.id)">
                      <ion-icon :icon="layersOutline" aria-hidden="true" />
                    </button>
                    <template v-if="m.source === 'appareil'">
                      <button type="button" class="mini" aria-label="Monter" @click="store.moveImage(s.id, m.id, -1)">
                        <ion-icon :icon="chevronUp" aria-hidden="true" />
                      </button>
                      <button type="button" class="mini" aria-label="Descendre" @click="store.moveImage(s.id, m.id, 1)">
                        <ion-icon :icon="chevronDown" aria-hidden="true" />
                      </button>
                      <button type="button" class="mini danger" aria-label="Supprimer" @click="remove(s.id, m.id, m.name)">
                        <ion-icon :icon="trashOutline" aria-hidden="true" />
                      </button>
                    </template>
                  </div>
                </li>
              </ul>
              <p v-else class="hint">
                Ajoute une image avec <strong>+</strong>, ou dépose-la dans <code>src/assets/maquettes/{{ s.id }}/</code> du dépôt.
              </p>

              <label class="notes">
                <span>Notes</span>
                <textarea
                  :value="store.screen(s.id).notes"
                  rows="3"
                  maxlength="2000"
                  placeholder="Écarts à corriger, idées, éléments manquants…"
                  @change="(e) => store.setNotes(s.id, (e.target as HTMLTextAreaElement).value)"
                />
              </label>
            </section>
          </li>
        </ul>
      </div>

      <!-- Visionneuse plein écran -->
      <div v-if="viewer" class="viewer" role="dialog" aria-modal="true" :aria-label="current?.name" @keydown.esc="viewer = null">
        <div class="v-top">
          <span>{{ screenById(viewer.screen)?.label }} · {{ current?.name }} ({{ viewer.index + 1 }}/{{ viewerList.length }})</span>
          <button type="button" class="icon-btn" aria-label="Taille réelle" :class="{ on: zoom }" @click="zoom = !zoom">
            <ion-icon :icon="zoom ? contractOutline : expandOutline" aria-hidden="true" />
          </button>
          <button type="button" class="icon-btn" aria-label="Fermer" @click="viewer = null">
            <ion-icon :icon="closeOutline" aria-hidden="true" />
          </button>
        </div>
        <div class="v-stage" :class="{ zoom }">
          <img v-if="current" :src="current.url" :alt="current.name" />
        </div>
        <div class="v-bottom">
          <button type="button" class="icon-btn" aria-label="Précédente" :disabled="viewerList.length < 2" @click="stepViewer(-1)">
            <ion-icon :icon="chevronBack" aria-hidden="true" />
          </button>
          <button v-if="current" type="button" class="action" @click="compare(viewer.screen, current.id)">
            <ion-icon :icon="layersOutline" aria-hidden="true" />
            Comparer sur l’écran
          </button>
          <button type="button" class="icon-btn" aria-label="Suivante" :disabled="viewerList.length < 2" @click="stepViewer(1)">
            <ion-icon :icon="chevronForward" aria-hidden="true" />
          </button>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import {
  addOutline,
  arrowBack,
  chevronBack,
  chevronDown,
  chevronForward,
  chevronUp,
  closeOutline,
  cloudUploadOutline,
  contractOutline,
  downloadOutline,
  expandOutline,
  imageOutline,
  layersOutline,
  playOutline,
  trashOutline,
} from 'ionicons/icons';
import { PARCOURS_SCREENS, screenById } from '@/data/maquettes';
import { useMaquettesStore } from '@/stores/maquettes';
import { MAQUETTE_STATUSES, statusLabel, type MaquetteStatus } from '@/utils/maquettes';

/** Gestion des maquettes : une carte par écran du parcours, statut, images, notes, comparaison. */
type Filter = 'tous' | MaquetteStatus;
const FILTERS: Array<{ v: Filter; label: string }> = [{ v: 'tous', label: 'Tous' }, ...MAQUETTE_STATUSES];

const store = useMaquettesStore();
const router = useRouter();
const filter = ref<Filter>('tous');
const selected = ref<string | null>(null);
const message = ref('');
const busy = ref(false);
const viewer = ref<{ screen: string; index: number } | null>(null);
const zoom = ref(false);

const shown = computed(() => PARCOURS_SCREENS.filter((s) => filter.value === 'tous' || store.screen(s.id).status === filter.value));
const count = (f: Filter) => (f === 'tous' ? PARCOURS_SCREENS.length : PARCOURS_SCREENS.filter((s) => store.screen(s.id).status === f).length);
const pct = (n: number) => (store.progress.total ? (n / store.progress.total) * 100 : 0);
const cover = (id: string) => store.maquettes(id).find((m) => m.url)?.url ?? '';

const viewerList = computed(() => (viewer.value ? store.maquettes(viewer.value.screen) : []));
const current = computed(() => (viewer.value ? viewerList.value[viewer.value.index] ?? null : null));

function select(id: string) {
  selected.value = selected.value === id ? null : id;
}

function view(screen: string, index: number) {
  zoom.value = false;
  viewer.value = { screen, index };
}
function stepViewer(d: number) {
  if (!viewer.value) return;
  const n = viewerList.value.length;
  viewer.value = { ...viewer.value, index: (viewer.value.index + d + n) % n };
}

async function addFiles(id: string, e: Event) {
  const input = e.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  input.value = '';
  if (!files.length) return;
  busy.value = true;
  try {
    const n = await store.addImages(id, files);
    message.value = n ? `${n} maquette${n > 1 ? 's' : ''} ajoutée${n > 1 ? 's' : ''} à « ${screenById(id)?.label} ».` : 'Aucune image reconnue.';
    selected.value = id;
  } catch (err) {
    message.value = err instanceof Error ? err.message : 'L’image n’a pas pu être ajoutée.';
  } finally {
    busy.value = false;
  }
}

async function remove(screen: string, imgId: string, name: string) {
  if (!window.confirm(`Supprimer la maquette « ${name} » de cet appareil ?`)) return;
  await store.removeImage(screen, imgId);
  if (viewer.value && viewer.value.index >= viewerList.value.length) viewer.value = null;
}

function openScreen(id: string) {
  const s = screenById(id);
  if (s?.open) void router.push(s.open);
}

function compare(screen: string, imageId: string) {
  store.startOverlay(screen, imageId);
  viewer.value = null;
  const s = screenById(screen);
  if (s?.open) void router.push(s.open);
  else message.value = `Calque prêt : il s’affichera dès que tu ouvriras l’écran « ${s?.label} » dans le jeu.`;
}

async function exportAll() {
  busy.value = true;
  try {
    const json = await store.exportJson();
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `maquettes-parcours-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    message.value = 'Export prêt : le fichier contient les statuts, notes et images de l’appareil.';
  } catch {
    message.value = 'L’export n’a pas abouti.';
  } finally {
    busy.value = false;
  }
}

async function importAll(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  busy.value = true;
  try {
    const n = await store.importJson(await file.text());
    message.value = `Import terminé : ${n} nouvelle${n > 1 ? 's' : ''} image${n > 1 ? 's' : ''}.`;
  } catch (err) {
    message.value = err instanceof Error ? err.message : 'Import impossible.';
  } finally {
    busy.value = false;
  }
}

function close() {
  if (window.history.length > 1) router.back();
  else void router.replace('/tabs/rpg/settings');
}

onMounted(() => void store.load());
</script>

<style scoped>
.mq-content {
  --background: #12523a;
}
.mq {
  --ink: #1d2e26;
  --cream: #fbf5e6;
  --todo: #9aa39d;
  --wip: #f0a020;
  --done: #2fae5a;
  box-sizing: border-box;
  max-width: 1180px;
  margin: 0 auto;
  padding: calc(env(safe-area-inset-top) + 10px) 12px calc(env(safe-area-inset-bottom) + 24px);
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
  color: var(--cream);
}
.top {
  display: flex;
  align-items: center;
  gap: 8px;
}
.title {
  flex: 1;
  min-width: 0;
}
.title h1 {
  margin: 0;
  font-size: 1.2rem;
}
.title p {
  margin: 2px 0 0;
  font-size: 0.8rem;
  opacity: 0.85;
}
.icon-btn {
  display: inline-grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex: none;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.2);
  color: inherit;
  font-size: 1.3rem;
  cursor: pointer;
}
.icon-btn.on {
  background: #f8d048;
  color: var(--ink);
}
.icon-btn:disabled {
  opacity: 0.4;
}
.bar {
  display: flex;
  height: 10px;
  margin: 12px 0 10px;
  border-radius: 6px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.15);
}
.bar-done {
  background: var(--done);
}
.bar-wip {
  background: var(--wip);
}
.filters {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 4px;
}
.filters button {
  flex: none;
  padding: 6px 12px;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  color: inherit;
  font: inherit;
  font-size: 0.85rem;
}
.filters button.on {
  background: var(--cream);
  color: var(--ink);
}
.filters small {
  opacity: 0.7;
}
.message {
  margin: 10px 0 0;
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(248, 208, 72, 0.2);
  font-size: 0.85rem;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr));
  gap: 12px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}
.card {
  display: flex;
  flex-direction: column;
  border: 3px solid var(--todo);
  border-radius: 16px;
  background: var(--cream);
  color: var(--ink);
  overflow: hidden;
}
.card.en-cours {
  border-color: var(--wip);
}
.card.integree {
  border-color: var(--done);
}
.card.open {
  grid-column: 1 / -1;
}
.thumb {
  position: relative;
  display: block;
  height: clamp(110px, 28vw, 170px);
  padding: 0;
  border: 0;
  background: #dfe6df;
  cursor: pointer;
}
.card.open .thumb {
  height: 200px;
}
.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.thumb .empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 4px;
  color: #7a857e;
  font-size: 0.8rem;
}
.thumb .empty ion-icon {
  font-size: 2rem;
}
.count {
  position: absolute;
  right: 8px;
  top: 8px;
  min-width: 24px;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 0.75rem;
}
.info {
  display: flex;
  flex-direction: column;
  padding: 8px 10px 0;
}
.info small {
  opacity: 0.7;
}
.row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px 10px;
}
.chip {
  flex: 1;
  padding: 6px 10px;
  border: 0;
  border-radius: 999px;
  background: var(--todo);
  color: #fff;
  font: inherit;
  font-size: 0.8rem;
  text-align: left;
  cursor: pointer;
}
.chip.en-cours {
  background: var(--wip);
}
.chip.integree {
  background: var(--done);
}
.mini {
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: none;
  border: 2px solid #cfc6a8;
  border-radius: 10px;
  background: #fff;
  color: var(--ink);
  font-size: 1.1rem;
  cursor: pointer;
}
.mini.on {
  border-color: #1f9a4a;
  background: #1f9a4a;
  color: #fff;
}
.mini.danger {
  color: #c0392b;
}
.detail {
  padding: 0 10px 12px;
  border-top: 2px dashed #e4dcc0;
}
.seg {
  display: flex;
  gap: 4px;
  margin: 10px 0;
}
.seg button {
  flex: 1;
  padding: 6px 4px;
  border: 2px solid #cfc6a8;
  border-radius: 10px;
  background: #fff;
  color: var(--ink);
  font: inherit;
  font-size: 0.8rem;
}
.seg button.on {
  border-color: var(--ink);
  background: var(--ink);
  color: var(--cream);
}
.shots {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.shot {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
}
.shot-img {
  height: 110px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  overflow: hidden;
  background: #eee;
  cursor: zoom-in;
}
.shot-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.shot-meta {
  display: flex;
  align-items: center;
  gap: 4px;
}
.shot-meta .name {
  flex: 1;
  min-width: 0;
  border: 0;
  border-bottom: 1px dashed transparent;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 0.8rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
input.name:focus {
  border-bottom-color: #999;
  outline: none;
}
.src {
  flex: none;
  padding: 1px 6px;
  border-radius: 6px;
  background: #eef3ee;
  font-size: 0.65rem;
}
.shot-actions {
  display: flex;
  gap: 4px;
}
.shot-actions .mini {
  width: 30px;
  height: 30px;
  font-size: 0.95rem;
}
.hint {
  margin: 0;
  font-size: 0.85rem;
}
.notes {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 10px;
  font-size: 0.85rem;
}
.notes textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 8px;
  border: 2px solid #cfc6a8;
  border-radius: 10px;
  background: #fff;
  color: var(--ink);
  font: inherit;
  resize: vertical;
}

/* Visionneuse */
.viewer {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  background: rgba(5, 15, 10, 0.95);
  color: #fff;
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
}
.v-top,
.v-bottom {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: calc(env(safe-area-inset-top) + 8px) 10px 8px;
}
.v-top span {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.9rem;
}
.v-bottom {
  justify-content: center;
  padding: 8px 10px calc(env(safe-area-inset-bottom) + 10px);
}
.v-stage {
  flex: 1;
  min-height: 0;
  display: grid;
  place-items: center;
  overflow: auto;
  touch-action: pan-x pan-y pinch-zoom;
}
.v-stage img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}
.v-stage.zoom {
  place-items: start;
}
.v-stage.zoom img {
  max-width: none;
  max-height: none;
}
.action {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border: 0;
  border-radius: 999px;
  background: #1f9a4a;
  color: #fff;
  font: inherit;
}
</style>
