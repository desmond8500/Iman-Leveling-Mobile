<template>
  <ion-page>
    <ion-content class="art-content game-screen" :fullscreen="true">
      <div class="art">
        <header class="top">
          <button type="button" class="icon-btn" aria-label="Retour" @click="close">
            <ion-icon :icon="arrowBack" aria-hidden="true" />
          </button>
          <div class="title">
            <h1>Images du jeu</h1>
            <p>
              {{ store.stats.total }} images · {{ store.stats.replaced }} remplacée{{ store.stats.replaced > 1 ? 's' : '' }} ·
              <span class="low">{{ store.stats.low }} en faible résolution</span>
              <span v-if="store.measuring"> · analyse {{ store.stats.measured }}/{{ store.stats.total }}…</span>
            </p>
          </div>
          <button type="button" class="icon-btn" aria-label="Exporter les remplacements (.zip)" title="Exporter (.zip)" :disabled="!store.stats.replaced || busy" @click="exportZip">
            <ion-icon :icon="downloadOutline" aria-hidden="true" />
          </button>
          <button type="button" class="icon-btn" aria-label="Relancer le jeu" title="Relancer le jeu" @click="reload">
            <ion-icon :icon="refreshOutline" aria-hidden="true" />
          </button>
        </header>

        <div class="tools">
          <label class="search">
            <ion-icon :icon="searchOutline" aria-hidden="true" />
            <input v-model.trim="query" type="search" placeholder="Rechercher (nom, dossier)" aria-label="Rechercher une image" />
          </label>
          <nav class="chips" aria-label="Filtrer par qualité">
            <button v-for="f in FILTERS" :key="f.v" type="button" :class="[f.v, { on: filter === f.v }]" @click="filter = f.v">
              {{ f.label }} <small>{{ countFilter(f.v) }}</small>
            </button>
          </nav>
          <nav class="chips" aria-label="Filtrer par dossier">
            <button type="button" :class="{ on: cat === null }" @click="cat = null">Tous les dossiers</button>
            <button v-for="c in categories" :key="c.id" type="button" :class="{ on: cat === c.id }" @click="cat = c.id">
              {{ c.label }} <small>{{ c.count }}</small>
            </button>
          </nav>
        </div>

        <p v-if="message" class="message" role="status">
          {{ message }}
          <button v-if="needsReload" type="button" class="link" @click="reload">Relancer le jeu</button>
        </p>

        <section v-for="g in groups" :key="g.id" class="group">
          <h2>{{ g.label }} <small>{{ g.items.length }}</small></h2>
          <ul class="grid">
            <li v-for="it in g.items" :key="it.path">
              <button type="button" class="tile" :class="it.quality ?? ''" :aria-label="`${it.name}, ${sizeText(it.current)}`" @click="open(it.path)">
                <span class="thumb checker">
                  <img :src="it.shown" alt="" loading="lazy" decoding="async" />
                </span>
                <span class="meta">
                  <span class="name">{{ it.name }}</span>
                  <span class="dims">
                    <i class="dot" :class="it.quality ?? ''" aria-hidden="true" />
                    {{ sizeText(it.current) }}
                  </span>
                </span>
                <span v-if="it.override" class="tag">Remplacée</span>
              </button>
            </li>
          </ul>
        </section>
        <p v-if="!groups.length" class="empty">Aucune image ne correspond.</p>

        <button v-if="store.stats.replaced" type="button" class="reset" @click="revertAll">Rétablir toutes les images d’origine</button>
      </div>

      <!-- Fiche d'une image -->
      <div v-if="item" class="sheet" role="dialog" aria-modal="true" :aria-label="item.name">
        <div class="s-top">
          <div class="s-title">
            <strong>{{ item.name }}</strong>
            <small>src/assets/{{ item.path }}</small>
          </div>
          <button type="button" class="icon-btn" :class="{ on: zoom }" :aria-label="zoom ? 'Ajuster à l’écran' : 'Taille réelle'" @click="zoom = !zoom">
            <ion-icon :icon="zoom ? contractOutline : expandOutline" aria-hidden="true" />
          </button>
          <button type="button" class="icon-btn" aria-label="Fermer" @click="closeSheet">
            <ion-icon :icon="closeOutline" aria-hidden="true" />
          </button>
        </div>

        <!-- Remplacement en attente : avant / après -->
        <template v-if="pending">
          <div class="compare">
            <figure>
              <div class="stage checker" :class="{ zoom }"><img :src="originalUrl(item.url)" alt="Avant" /></div>
              <figcaption>Avant · {{ sizeText(item.current) }}</figcaption>
            </figure>
            <figure>
              <div class="stage checker" :class="{ zoom }"><img :src="pending.url" alt="Après" /></div>
              <figcaption>Après · {{ sizeText(pending.size) }} · {{ formatBytes(pending.file.size) }}</figcaption>
            </figure>
          </div>
          <ul v-if="pendingWarnings.length" class="warn">
            <li v-for="w in pendingWarnings" :key="w">{{ w }}</li>
          </ul>
          <p v-else class="ok">Même proportions{{ pendingBetter ? ', image plus fine' : '' }} : tout bon.</p>
          <div class="s-actions">
            <button type="button" class="btn light" @click="cancelPending">Annuler</button>
            <button type="button" class="btn green" :disabled="busy" @click="confirmPending">Remplacer</button>
          </div>
        </template>

        <template v-else>
          <div v-if="item.override" class="seg" role="radiogroup" aria-label="Version affichée">
            <button type="button" role="radio" :aria-checked="!showOriginal" :class="{ on: !showOriginal }" @click="showOriginal = false">Remplacement</button>
            <button type="button" role="radio" :aria-checked="showOriginal" :class="{ on: showOriginal }" @click="showOriginal = true">Originale</button>
          </div>
          <div class="stage big checker" :class="{ zoom }">
            <img :src="showOriginal || !item.override ? originalUrl(item.url) : item.shown" :alt="item.name" />
          </div>

          <dl class="info">
            <dt>Dossier</dt>
            <dd>{{ categoryOf(item.path).label }}</dd>
            <dt>Genre</dt>
            <dd>{{ item.kind ? KIND_LABEL[item.kind] : '…' }}</dd>
            <dt>Originale</dt>
            <dd>{{ sizeText(item.original) }}<template v-if="origBytes"> · {{ formatBytes(origBytes) }}</template></dd>
            <template v-if="item.override">
              <dt>Remplacement</dt>
              <dd>{{ sizeText(item.current) }} · {{ formatBytes(item.override.size) }}<br /><small>{{ item.override.name }}</small></dd>
            </template>
            <dt>Résolution</dt>
            <dd>
              <span class="q" :class="item.quality ?? ''">{{ item.quality ? QUALITY_LABEL[item.quality] : '…' }}</span>
              <small v-if="item.current"> {{ Math.max(item.current.w, item.current.h) }} px, conseillé {{ item.recommended }} px</small>
            </dd>
          </dl>

          <div class="s-actions">
            <label class="btn green">
              <ion-icon :icon="swapHorizontalOutline" aria-hidden="true" />
              <span>{{ item.override ? 'Changer' : 'Remplacer' }}</span>
              <input type="file" accept="image/png,image/webp,image/jpeg" hidden @change="pick" />
            </label>
            <button v-if="item.override" type="button" class="btn light" @click="revert">
              <ion-icon :icon="arrowUndoOutline" aria-hidden="true" />
              <span>Rétablir l’original</span>
            </button>
            <button type="button" class="btn light" @click="download">
              <ion-icon :icon="downloadOutline" aria-hidden="true" />
              <span>Télécharger</span>
            </button>
          </div>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import {
  arrowBack,
  arrowUndoOutline,
  closeOutline,
  contractOutline,
  downloadOutline,
  expandOutline,
  refreshOutline,
  searchOutline,
  swapHorizontalOutline,
} from 'ionicons/icons';
import { getOverrideBlob } from '@/services/artOverrides';
import { measure, originalUrl, useGameArtStore, type ArtItem, type Size } from '@/stores/gameArt';
import { ART_CATEGORIES, artFileName, categoryOf, checkReplacement, formatBytes, KIND_LABEL, QUALITY_LABEL } from '@/utils/gameArt';

/** Galerie des images du jeu : voir chaque sprite ou fond à part, vérifier sa résolution, le remplacer. */
type Filter = 'toutes' | 'faible' | 'moyenne' | 'remplacees';
const FILTERS: Array<{ v: Filter; label: string }> = [
  { v: 'toutes', label: 'Toutes' },
  { v: 'faible', label: 'Faible résolution' },
  { v: 'moyenne', label: 'Moyenne' },
  { v: 'remplacees', label: 'Remplacées' },
];

const store = useGameArtStore();
const router = useRouter();
const route = useRoute();
const query = ref('');
const filter = ref<Filter>('toutes');
const cat = ref<string | null>(null);
const selected = ref<string | null>(null);
const zoom = ref(false);
const showOriginal = ref(false);
const origBytes = ref(0);
const busy = ref(false);
const message = ref('');
const needsReload = ref(false);
const pending = ref<{ file: File; url: string; size: Size } | null>(null);

const sizeText = (s: Size | null) => (s ? (s.w ? `${s.w}×${s.h}` : 'illisible') : '…');

const matches = (it: ArtItem, f: Filter) =>
  f === 'toutes' || (f === 'remplacees' ? !!it.override : it.quality === f);

const searched = computed(() => {
  const q = query.value.toLowerCase();
  return store.items.filter((it) => !q || it.path.toLowerCase().includes(q) || it.name.toLowerCase().includes(q));
});
const countFilter = (f: Filter) => searched.value.filter((it) => (cat.value === null || it.category === cat.value) && matches(it, f)).length;

const categories = computed(() =>
  ART_CATEGORIES.map((c) => ({ ...c, count: searched.value.filter((it) => it.category === c.id && matches(it, filter.value)).length })).filter(
    (c) => c.count > 0 || c.id === cat.value,
  ),
);

const groups = computed(() =>
  ART_CATEGORIES.filter((c) => cat.value === null || c.id === cat.value)
    .map((c) => ({ ...c, items: searched.value.filter((it) => it.category === c.id && matches(it, filter.value)) }))
    .filter((g) => g.items.length),
);

const item = computed(() => (selected.value ? store.items.find((i) => i.path === selected.value) ?? null : null));

const pendingWarnings = computed(() => (pending.value && item.value?.original ? checkReplacement(item.value.original, pending.value.size) : []));
const pendingBetter = computed(() => {
  const o = item.value?.original;
  const p = pending.value?.size;
  return !!(o && p && p.w * p.h > o.w * o.h);
});

function open(path: string) {
  selected.value = path;
  zoom.value = false;
  showOriginal.value = false;
  origBytes.value = 0;
  const it = store.items.find((i) => i.path === path);
  if (it) {
    void fetch(originalUrl(it.url))
      .then((r) => r.blob())
      .then((b) => {
        if (selected.value === path) origBytes.value = b.size;
      })
      .catch(() => undefined);
  }
  void router.replace({ query: { ...route.query, image: path } });
}

function closeSheet() {
  cancelPending();
  selected.value = null;
  const q = { ...route.query };
  delete q.image;
  void router.replace({ query: q });
}

async function pick(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    message.value = 'Choisis une image (PNG, WebP ou JPEG).';
    return;
  }
  const url = URL.createObjectURL(file);
  try {
    pending.value = { file, url, size: await measure(url) };
  } catch {
    URL.revokeObjectURL(url);
    message.value = 'Cette image n’a pas pu être lue.';
  }
}

function cancelPending() {
  if (pending.value) URL.revokeObjectURL(pending.value.url);
  pending.value = null;
}

async function confirmPending() {
  if (!pending.value || !item.value) return;
  busy.value = true;
  try {
    await store.replace(item.value.path, pending.value.file, pending.value.file.name);
    message.value = `« ${item.value.name} » est remplacée sur cet appareil. Les écrans déjà ouverts la montreront après relance.`;
    needsReload.value = true;
    cancelPending();
  } catch (err) {
    message.value = err instanceof Error ? err.message : 'Le remplacement n’a pas abouti.';
  } finally {
    busy.value = false;
  }
}

async function revert() {
  if (!item.value) return;
  await store.revert(item.value.path);
  showOriginal.value = false;
  message.value = `« ${item.value.name} » a retrouvé son image d’origine.`;
  needsReload.value = true;
}

async function revertAll() {
  if (!window.confirm('Rétablir toutes les images d’origine ? Les remplacements de cet appareil seront supprimés.')) return;
  await store.revertAll();
  message.value = 'Toutes les images d’origine sont rétablies.';
  needsReload.value = true;
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

async function download() {
  if (!item.value) return;
  const blob = item.value.override && !showOriginal.value ? await getOverrideBlob(item.value.path) : await fetch(originalUrl(item.value.url)).then((r) => r.blob());
  if (blob) save(blob, artFileName(item.value.path));
}

async function exportZip() {
  busy.value = true;
  try {
    save(await store.exportZip(), `images-iman-leveling-${new Date().toISOString().slice(0, 10)}.zip`);
    message.value = 'Archive prête : décompresse-la à la racine du dépôt, chaque image remplace celle de src/assets/.';
  } catch {
    message.value = 'L’export n’a pas abouti.';
  } finally {
    busy.value = false;
  }
}

function reload() {
  window.location.reload();
}

function close() {
  if (window.history.length > 1) router.back();
  else void router.replace('/tabs/rpg/settings');
}

watch(
  () => route.query.image,
  (v) => {
    if (typeof v === 'string' && v !== selected.value && store.items.some((i) => i.path === v)) open(v);
  },
  { immediate: true },
);

onMounted(() => void store.measureAll());
</script>

<style scoped>
.art-content {
  --background: #12523a;
}
.art {
  --ink: #1d2e26;
  --cream: #fbf5e6;
  --good: #2fae5a;
  --mid: #f0a020;
  --low: #e04a3a;
  box-sizing: border-box;
  max-width: 1280px;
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
  font-size: 0.78rem;
  opacity: 0.9;
}
.title .low {
  color: #ffb4a8;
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
  opacity: 0.35;
}
.tools {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 10px -12px 0;
  padding: 8px 12px;
  background: #12523a;
}
.search {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.12);
}
.search input {
  flex: 1;
  min-width: 0;
  height: 38px;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  outline: none;
}
.chips {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}
.chips button {
  flex: none;
  padding: 5px 11px;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  color: inherit;
  font: inherit;
  font-size: 0.8rem;
}
.chips button.on {
  background: var(--cream);
  color: var(--ink);
}
.chips button.faible:not(.on) small {
  color: #ffb4a8;
}
.chips small {
  opacity: 0.75;
}
.message {
  margin: 10px 0 0;
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(248, 208, 72, 0.2);
  font-size: 0.85rem;
}
.link {
  margin-left: 6px;
  border: 0;
  background: none;
  color: #f8d048;
  font: inherit;
  text-decoration: underline;
}
.group h2 {
  margin: 16px 0 8px;
  font-size: 0.95rem;
}
.group h2 small {
  opacity: 0.65;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.tile {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 12px;
  background: var(--cream);
  color: var(--ink);
  text-align: left;
  overflow: hidden;
  cursor: pointer;
}
.tile.faible {
  border-color: var(--low);
}
.thumb {
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  padding: 6px;
}
.thumb img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}
.checker {
  background-color: #e9e9e9;
  background-image:
    linear-gradient(45deg, #cfcfcf 25%, transparent 25%),
    linear-gradient(-45deg, #cfcfcf 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #cfcfcf 75%),
    linear-gradient(-45deg, transparent 75%, #cfcfcf 75%);
  background-size: 16px 16px;
  background-position: 0 0, 0 8px, 8px -8px, -8px 0;
}
.meta {
  display: flex;
  flex-direction: column;
  padding: 4px 6px 6px;
  font-size: 0.7rem;
  line-height: 1.2;
}
.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 700;
}
.dims {
  display: flex;
  align-items: center;
  gap: 4px;
  opacity: 0.8;
}
.dot {
  width: 8px;
  height: 8px;
  flex: none;
  border-radius: 50%;
  background: #bbb;
}
.dot.bonne {
  background: var(--good);
}
.dot.moyenne {
  background: var(--mid);
}
.dot.faible {
  background: var(--low);
}
.tag {
  position: absolute;
  left: 4px;
  top: 4px;
  padding: 1px 6px;
  border-radius: 6px;
  background: #3b82f6;
  color: #fff;
  font-size: 0.62rem;
}
.empty {
  margin-top: 24px;
  text-align: center;
  opacity: 0.8;
}
.reset {
  display: block;
  margin: 24px auto 0;
  padding: 10px 16px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-radius: 999px;
  background: none;
  color: inherit;
  font: inherit;
}

/* Fiche */
.sheet {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: calc(env(safe-area-inset-top) + 8px) 12px calc(env(safe-area-inset-bottom) + 12px);
  background: rgba(8, 20, 14, 0.97);
  color: #fff;
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
  overflow-y: auto;
}
.s-top {
  display: flex;
  align-items: center;
  gap: 8px;
}
.s-title {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.s-title small {
  opacity: 0.7;
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 0.72rem;
  word-break: break-all;
}
.seg {
  display: flex;
  gap: 4px;
}
.seg button {
  flex: 1;
  padding: 7px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 10px;
  background: none;
  color: inherit;
  font: inherit;
  font-size: 0.85rem;
}
.seg button.on {
  background: var(--cream);
  color: var(--ink);
}
.stage {
  display: grid;
  place-items: center;
  min-height: 160px;
  border-radius: 12px;
  overflow: auto;
  touch-action: pan-x pan-y pinch-zoom;
}
.stage.big {
  flex: 1 1 auto;
  min-height: 40vh;
  max-height: 60vh;
}
.stage img {
  max-width: 100%;
  max-height: 58vh;
  object-fit: contain;
}
.stage.zoom {
  place-items: start;
}
.stage.zoom img {
  max-width: none;
  max-height: none;
  image-rendering: pixelated;
}
.compare {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
.compare figure {
  margin: 0;
  min-width: 0;
}
.compare .stage {
  height: 40vh;
}
.compare figcaption {
  margin-top: 4px;
  font-size: 0.78rem;
  text-align: center;
  opacity: 0.85;
}
.warn {
  margin: 0;
  padding: 8px 12px 8px 28px;
  border-radius: 10px;
  background: rgba(224, 74, 58, 0.2);
  font-size: 0.82rem;
}
.ok {
  margin: 0;
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(47, 174, 90, 0.25);
  font-size: 0.85rem;
}
.info {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 12px;
  margin: 0;
  font-size: 0.85rem;
}
.info dt {
  opacity: 0.7;
}
.info dd {
  margin: 0;
}
.q {
  padding: 1px 8px;
  border-radius: 6px;
  background: #777;
}
.q.bonne {
  background: var(--good, #2fae5a);
}
.q.moyenne {
  background: var(--mid, #f0a020);
}
.q.faible {
  background: var(--low, #e04a3a);
}
.s-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}
.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border: 0;
  border-radius: 999px;
  font: inherit;
  font-size: 0.9rem;
  cursor: pointer;
}
.btn.green {
  background: #1f9a4a;
  color: #fff;
}
.btn.light {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
}
.btn:disabled {
  opacity: 0.5;
}
</style>
