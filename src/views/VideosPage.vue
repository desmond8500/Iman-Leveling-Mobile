<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/more" text="" />
        </ion-buttons>
        <ion-title>Vidéos</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="iman-content" :fullscreen="true">
      <div class="wrap">
        <section class="card">
          <form class="link" @submit.prevent="addLink">
            <input v-model="link" type="text" inputmode="url" autocomplete="off" autocapitalize="off" placeholder="Lien YouTube ou .mp4" aria-label="Lien de la vidéo" />
            <button type="submit" class="btn gold" :disabled="!link.trim() || !!store.job">Ajouter</button>
          </form>
          <label class="btn ghost" :class="{ off: !!store.job }">
            <ion-icon :icon="folderOpenOutline" aria-hidden="true" />
            Importer une vidéo du téléphone
            <input class="sr" type="file" accept="video/*" :disabled="!!store.job" @change="pick" />
          </label>
          <p class="hint">
            <strong>Hors ligne :</strong> vidéos du téléphone et liens directs, gardés dans l’app.
            <strong>En ligne :</strong> vidéos et Shorts YouTube. Pour les voir sans connexion, utilise le bouton « Télécharger » de l’application YouTube, si elle le propose.
          </p>
          <div v-if="store.job" class="job" role="status">
            <span>{{ store.job.label }}<template v-if="store.job.part !== null"> {{ Math.round(store.job.part * 100) }} %</template></span>
            <button v-if="store.job.label === 'Téléchargement…'" type="button" class="text-btn" @click="store.cancel()">Annuler</button>
            <ion-progress-bar :type="store.job.part === null ? 'indeterminate' : 'determinate'" :value="store.job.part ?? 0" />
          </div>
          <p v-if="message" class="message" :class="{ error }" role="status">{{ message }}</p>
        </section>

        <div v-if="store.items.length" class="chips" role="group" aria-label="Filtrer">
          <button v-for="f in FILTERS" :key="f.v" type="button" class="chip" :class="{ active: filter === f.v }" :aria-pressed="filter === f.v" @click="filter = f.v">{{ f.label }}</button>
        </div>

        <ul class="list">
          <li v-for="v in shown" :key="v.id" class="video">
            <button type="button" class="play" :aria-label="`Lire ${v.title}`" @click="play(v)">
              <span class="thumb">
                <img v-if="thumb(v)" :src="thumb(v)" alt="" loading="lazy" @error="($event.target as HTMLImageElement).hidden = true" />
                <ion-icon :icon="playCircle" aria-hidden="true" />
              </span>
              <span class="text">
                <strong>{{ v.title }}</strong>
                <small v-if="v.kind === 'file'"><b class="tag on">Hors ligne</b> {{ v.duration ? `${formatDuration(v.duration)} · ` : '' }}{{ formatBytes(v.size) }}</small>
                <small v-else><b class="tag">En ligne</b> {{ v.short ? 'Short YouTube' : 'YouTube' }}</small>
              </span>
            </button>
            <button type="button" class="icon" :aria-label="`Renommer ${v.title}`" @click="askRename(v)"><ion-icon :icon="createOutline" aria-hidden="true" /></button>
            <button type="button" class="icon" :aria-label="`Supprimer ${v.title}`" @click="askRemove(v)"><ion-icon :icon="trashOutline" aria-hidden="true" /></button>
          </li>
        </ul>
        <p v-if="store.loaded && !shown.length" class="empty">{{ store.items.length ? 'Aucune vidéo dans cette catégorie.' : 'Aucune vidéo pour l’instant. Colle un lien ou importe un fichier.' }}</p>
        <p v-if="store.usedBytes" class="empty">Place utilisée : {{ formatBytes(store.usedBytes) }}</p>
      </div>

      <ion-modal :is-open="!!current" class="video-modal" @did-dismiss="stop">
        <div v-if="current" class="player">
          <div class="bar">
            <strong>{{ current.title }}</strong>
            <a v-if="current.kind === 'youtube'" class="btn gold" :href="youtubeWatchUrl(current)" target="_blank" rel="noopener">Ouvrir dans YouTube</a>
            <button type="button" class="icon" aria-label="Fermer" @click="stop"><ion-icon :icon="closeOutline" aria-hidden="true" /></button>
          </div>
          <iframe
            v-if="current.kind === 'youtube' && online"
            :src="youtubeEmbedUrl(current.youtubeId)"
            :title="current.title"
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerpolicy="strict-origin-when-cross-origin"
          />
          <p v-else-if="current.kind === 'youtube'" class="offline">Pas de connexion : les vidéos YouTube se lisent en ligne.</p>
          <video v-else-if="fileUrl" :src="fileUrl" controls autoplay playsinline controlslist="nofullscreen nodownload" />
        </div>
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { alertController, IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonModal, IonPage, IonProgressBar, IonTitle, IonToolbar, onIonViewWillLeave } from '@ionic/vue';
import { closeOutline, createOutline, folderOpenOutline, playCircle, trashOutline } from 'ionicons/icons';
import { getVideoFile } from '@/services/videoFiles';
import { useVideosStore } from '@/stores/videos';
import { formatBytes } from '@/utils/gameArt';
import { formatDuration, youtubeEmbedUrl, youtubeThumbUrl, youtubeWatchUrl, type VideoItem } from '@/utils/videos';

type Filter = 'all' | VideoItem['kind'];
const FILTERS: Array<{ v: Filter; label: string }> = [
  { v: 'all', label: 'Toutes' },
  { v: 'file', label: 'Hors ligne' },
  { v: 'youtube', label: 'YouTube' },
];

const store = useVideosStore();
const link = ref('');
const filter = ref<Filter>('all');
const message = ref('');
const error = ref(false);
const current = ref<VideoItem | null>(null);
const fileUrl = ref('');
const online = ref(navigator.onLine);

const shown = computed(() => store.items.filter((v) => filter.value === 'all' || v.kind === filter.value));
const thumb = (v: VideoItem) => (v.kind === 'file' ? v.poster : online.value ? youtubeThumbUrl(v.youtubeId) : '');

function say(text: string, isError = false) {
  message.value = text;
  error.value = isError;
}

async function attempt(task: () => Promise<string>) {
  say('');
  try {
    say(await task());
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') say('Téléchargement annulé.');
    else say(err instanceof Error ? err.message : 'L’opération n’a pas abouti.', true);
  }
}

const addLink = () =>
  attempt(async () => {
    const kind = await store.addLink(link.value);
    link.value = '';
    return kind === 'file' ? 'Vidéo téléchargée : elle se lit sans connexion.' : 'Vidéo YouTube ajoutée (lecture en ligne).';
  });

async function pick(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file)
    await attempt(async () => {
      await store.importFile(file);
      return 'Vidéo importée : elle se lit sans connexion.';
    });
  input.value = '';
}

async function play(v: VideoItem) {
  if (v.kind === 'file') {
    const blob = await getVideoFile(v.id).catch(() => undefined);
    if (!blob) return say('Le fichier de cette vidéo est introuvable. Supprime-la puis importe-la de nouveau.', true);
    fileUrl.value = URL.createObjectURL(blob);
  }
  current.value = v;
}

function stop() {
  current.value = null;
  if (fileUrl.value) URL.revokeObjectURL(fileUrl.value);
  fileUrl.value = '';
}

async function askRename(v: VideoItem) {
  const alert = await alertController.create({
    header: 'Renommer',
    inputs: [{ name: 'title', value: v.title, attributes: { maxlength: 120 } }],
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Enregistrer', handler: (d: { title: string }) => void attempt(async () => (await store.rename(v.id, d.title), '')) },
    ],
  });
  await alert.present();
}

async function askRemove(v: VideoItem) {
  const alert = await alertController.create({
    header: 'Supprimer cette vidéo ?',
    message: v.kind === 'file' ? 'La copie gardée dans l’app sera effacée.' : 'Le lien sera retiré de ta liste.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Supprimer', role: 'destructive', handler: () => void attempt(async () => (await store.remove(v.id), 'Vidéo supprimée.')) },
    ],
  });
  await alert.present();
}

const syncOnline = () => (online.value = navigator.onLine);
onMounted(() => {
  window.addEventListener('online', syncOnline);
  window.addEventListener('offline', syncOnline);
  void store.load();
});
onBeforeUnmount(() => {
  window.removeEventListener('online', syncOnline);
  window.removeEventListener('offline', syncOnline);
  stop();
});
onIonViewWillLeave(stop);
</script>

<style scoped>
.wrap {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border-radius: 16px;
  background: var(--iman-card);
}
.link {
  display: flex;
  gap: 8px;
}
.link input {
  flex: 1;
  min-width: 0;
  padding: 0 12px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.2);
  color: inherit;
  font-size: 16px;
}
.btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
}
.btn.gold {
  background: var(--iman-gold);
  color: #06100e;
}
.btn.ghost {
  border: 1px solid var(--iman-gold);
  color: inherit;
}
.btn:disabled,
.btn.off {
  opacity: 0.5;
}
.btn:focus-within {
  outline: 2px solid var(--iman-emerald);
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}
.hint,
.message,
.empty {
  margin: 0;
  font-size: 13px;
  line-height: 1.45;
  color: var(--iman-text-soft);
}
.hint strong {
  color: var(--iman-gold);
}
.message {
  color: var(--iman-emerald);
}
.message.error {
  color: #ff9d8f;
}
.empty {
  text-align: center;
}
.job {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 14px;
}
.text-btn {
  min-height: 32px;
  background: none;
  color: var(--iman-gold);
  font-size: 14px;
}
.chips {
  display: flex;
  gap: 8px;
}
.chip {
  padding: 8px 14px;
  border: 1px solid rgba(242, 201, 76, 0.3);
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font-size: 13px;
}
.chip.active {
  background: var(--iman-gold);
  color: #06100e;
  font-weight: 700;
}
.list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.video {
  display: flex;
  align-items: center;
  border-radius: 16px;
  background: var(--iman-card);
  overflow: hidden;
}
.play {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
  background: none;
  color: inherit;
  text-align: left;
}
.thumb {
  position: relative;
  flex: none;
  display: grid;
  place-items: center;
  width: 96px;
  height: 64px;
  border-radius: 10px;
  background: #000;
  overflow: hidden;
}
.thumb img {
  position: absolute;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.thumb ion-icon {
  position: relative;
  font-size: 30px;
  color: #fff;
  filter: drop-shadow(0 1px 3px #000);
}
.text {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.text strong {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
  overflow-wrap: anywhere;
  font-size: 14px;
}
.text small {
  color: var(--iman-text-soft);
}
.tag {
  padding: 2px 6px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.12);
}
.tag.on {
  background: var(--iman-emerald);
  color: #06100e;
}
.icon {
  flex: none;
  width: 40px;
  height: 44px;
  background: none;
  color: var(--iman-text-soft);
  font-size: 20px;
}
.video-modal {
  --width: 100%;
  --height: 100%;
  --border-radius: 0;
  --background: #000;
}
.player {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
  background: #000;
  color: #fff;
}
.bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 6px 6px 14px;
}
.bar strong {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bar .icon {
  color: #fff;
  font-size: 26px;
}
.player video,
.player iframe {
  flex: 1;
  width: 100%;
  min-height: 0;
  border: 0;
}
.offline {
  margin: auto;
  padding: 24px;
  text-align: center;
}
</style>
