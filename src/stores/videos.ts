import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { loadJson, saveJson } from '@/services/storage';
import { downloadVideo, fetchYoutubeTitle, inspectVideo, removeVideoFile, saveVideoFile, videoFileIds } from '@/services/videoFiles';
import { normalizeVideos, parseVideoLink, titleFromPath, youtubeWatchUrl, type VideoItem } from '@/utils/videos';

const KEY = 'iman.videos.v1';
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Vidéos de l'utilisateur, les plus récentes en premier. */
export const useVideosStore = defineStore('videos', () => {
  const items = ref<VideoItem[]>([]);
  const loaded = ref(false);
  /** Ajout en cours : texte affiché et avancement (null = inconnu). */
  const job = ref<{ label: string; part: number | null } | null>(null);
  let abort: AbortController | null = null;

  const usedBytes = computed(() => items.value.reduce((n, v) => n + (v.kind === 'file' ? v.size : 0), 0));

  async function load() {
    if (loaded.value) return;
    const list = normalizeVideos(await loadJson<unknown>(KEY, []));
    try {
      const ids = await videoFileIds();
      // Après une restauration du téléphone, la liste peut revenir sans les fichiers.
      items.value = list.filter((v) => v.kind === 'youtube' || ids.includes(v.id));
      // Fichier sans fiche (app fermée pendant l'ajout) : il occuperait la place pour rien.
      for (const id of ids) if (!list.some((v) => v.id === id)) void removeVideoFile(id).catch(() => undefined);
    } catch {
      items.value = list;
    }
    loaded.value = true;
  }

  const commit = async (next: VideoItem[]) => {
    await saveJson(KEY, next);
    items.value = next;
  };

  async function store(blob: Blob, title: string) {
    job.value = { label: 'Enregistrement…', part: null };
    const { duration, poster } = await inspectVideo(blob);
    const id = newId();
    await saveVideoFile(id, blob);
    await commit([{ id, kind: 'file', title, addedAt: Date.now(), size: blob.size, duration, poster }, ...items.value]);
  }

  /** Un seul ajout à la fois. */
  async function run(label: string, task: (signal: AbortSignal) => Promise<void>) {
    if (job.value) throw new Error('Un ajout est déjà en cours.');
    abort = new AbortController();
    job.value = { label, part: null };
    try {
      await load();
      await task(abort.signal);
    } finally {
      job.value = null;
      abort = null;
    }
  }

  const importFile = (file: File) => run('Import…', () => store(file, titleFromPath(file.name)));

  /** Ajoute un lien : YouTube (gardé comme lien) ou fichier direct (téléchargé). Renvoie ce qui a été fait. */
  async function addLink(raw: string): Promise<'youtube' | 'file'> {
    const link = parseVideoLink(raw);
    if (link.type === 'invalid') throw new Error(link.reason);
    if (link.type === 'youtube') {
      await run('Ajout du lien…', async () => {
        const { youtubeId, short } = link;
        if (items.value.some((v) => v.kind === 'youtube' && v.youtubeId === youtubeId)) throw new Error('Cette vidéo est déjà dans ta liste.');
        const title = (await fetchYoutubeTitle(youtubeWatchUrl(link))) ?? (short ? 'Short YouTube' : 'Vidéo YouTube');
        await commit([{ id: newId(), kind: 'youtube', title, addedAt: Date.now(), youtubeId, short }, ...items.value]);
      });
      return 'youtube';
    }
    await run('Téléchargement…', async (signal) => {
      const blob = await downloadVideo(link.url, signal, (part) => {
        job.value = { label: 'Téléchargement…', part };
      });
      await store(blob, titleFromPath(link.url));
    });
    return 'file';
  }

  const cancel = () => abort?.abort();

  const rename = (id: string, title: string) => commit(items.value.map((v) => (v.id === id ? { ...v, title: title.trim() || v.title } : v)));

  async function remove(id: string) {
    const video = items.value.find((v) => v.id === id);
    await commit(items.value.filter((v) => v.id !== id));
    if (video?.kind === 'file') await removeVideoFile(id);
  }

  return { items, loaded, job, usedBytes, load, importFile, addLink, cancel, rename, remove };
});
