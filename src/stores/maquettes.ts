import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { loadJson, saveJson } from '@/services/storage';
import { blobToDataUrl, compressImage, dataUrlToBlob, deleteImage, getImage, putImage } from '@/services/maquetteImages';
import { PARCOURS_SCREEN_IDS, REPO_MAQUETTES } from '@/data/maquettes';
import {
  buildExport,
  cleanName,
  defaultMaquettes,
  emptyScreen,
  maquettesProgress,
  mergeMaquettes,
  newMaquetteId,
  newOverlay,
  nextStatus,
  normalizeMaquettes,
  NOTES_MAX,
  parseExport,
  type Maquette,
  type MaquetteStatus,
  type MaquettesState,
  type OverlayState,
  type ScreenMaquettes,
} from '@/utils/maquettes';

const KEY = 'iman.parcours.maquettes.v1';

/** Maquettes du Parcours : statut par écran, notes, images importées, calque de comparaison. */
export const useMaquettesStore = defineStore('maquettes', () => {
  const data = ref<MaquettesState>(defaultMaquettes());
  const loaded = ref(false);
  /** Adresses (object URL) des images de l'appareil déjà lues. */
  const urls = ref<Record<string, string>>({});
  let loading: Promise<void> | null = null;

  const persist = () => saveJson(KEY, data.value).catch(() => undefined);

  function screen(id: string): ScreenMaquettes {
    return data.value.screens[id] ?? emptyScreen();
  }
  function edit(id: string): ScreenMaquettes {
    return (data.value.screens[id] ??= emptyScreen());
  }

  /** Toutes les maquettes d'un écran : celles du dépôt puis celles de l'appareil. */
  function maquettes(id: string): Maquette[] {
    const device = screen(id).images.map<Maquette>((img) => ({ id: img.id, name: img.name, source: 'appareil', url: urls.value[img.id] ?? '' }));
    return [...(REPO_MAQUETTES[id] ?? []), ...device];
  }

  const progress = computed(() => maquettesProgress(data.value, PARCOURS_SCREEN_IDS, REPO_MAQUETTES));

  async function readUrl(id: string) {
    if (urls.value[id]) return;
    const blob = await getImage(id).catch(() => undefined);
    if (blob) urls.value = { ...urls.value, [id]: URL.createObjectURL(blob) };
  }

  function load() {
    loading ??= (async () => {
      data.value = normalizeMaquettes(await loadJson<unknown>(KEY, null));
      loaded.value = true;
      const ids = Object.values(data.value.screens).flatMap((s) => s.images.map((i) => i.id));
      await Promise.all(ids.map(readUrl));
    })();
    return loading;
  }

  function setStatus(id: string, status: MaquetteStatus) {
    edit(id).status = status;
    void persist();
  }
  function cycleStatus(id: string) {
    setStatus(id, nextStatus(screen(id).status));
  }
  function setNotes(id: string, notes: string) {
    edit(id).notes = notes.slice(0, NOTES_MAX);
    void persist();
  }

  /** Importe des images pour un écran ; renvoie le nombre d'images gardées. */
  async function addImages(id: string, files: File[]): Promise<number> {
    let added = 0;
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const blob = await compressImage(file);
      const imgId = newMaquetteId();
      await putImage(imgId, blob);
      urls.value = { ...urls.value, [imgId]: URL.createObjectURL(blob) };
      edit(id).images.push({ id: imgId, name: cleanName(file.name), addedAt: Date.now() });
      added++;
    }
    if (added && screen(id).status === 'a-faire') edit(id).status = 'en-cours';
    await persist();
    return added;
  }

  function renameImage(id: string, imgId: string, name: string) {
    const img = edit(id).images.find((i) => i.id === imgId);
    if (!img || !name.trim()) return;
    img.name = name.trim().slice(0, 80);
    void persist();
  }

  async function removeImage(id: string, imgId: string) {
    const s = edit(id);
    s.images = s.images.filter((i) => i.id !== imgId);
    if (data.value.overlay?.image === imgId) data.value.overlay = null;
    const url = urls.value[imgId];
    if (url) {
      URL.revokeObjectURL(url);
      const next = { ...urls.value };
      delete next[imgId];
      urls.value = next;
    }
    await deleteImage(imgId).catch(() => undefined);
    await persist();
  }

  /** Déplace une image de l'appareil d'un cran dans la liste de l'écran. */
  function moveImage(id: string, imgId: string, delta: -1 | 1) {
    const list = edit(id).images;
    const i = list.findIndex((x) => x.id === imgId);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    void persist();
  }

  // --- Calque de comparaison posé sur l'écran du jeu ---
  const overlay = computed(() => data.value.overlay);
  const overlayMaquette = computed<Maquette | null>(() => {
    const o = data.value.overlay;
    if (!o) return null;
    return maquettes(o.screen).find((m) => m.id === o.image) ?? null;
  });

  function startOverlay(screenId: string, imageId: string) {
    const prev = data.value.overlay;
    data.value.overlay = prev ? { ...prev, screen: screenId, image: imageId, visible: true } : newOverlay(screenId, imageId);
    void persist();
  }
  function updateOverlay(patch: Partial<OverlayState>) {
    if (!data.value.overlay) return;
    data.value.overlay = { ...data.value.overlay, ...patch };
    void persist();
  }
  /** Passe à la maquette suivante (ou précédente) du même écran. */
  function stepOverlay(delta: number) {
    const o = data.value.overlay;
    if (!o) return;
    const list = maquettes(o.screen);
    if (list.length < 2) return;
    const i = Math.max(0, list.findIndex((m) => m.id === o.image));
    updateOverlay({ image: list[(i + delta + list.length) % list.length].id });
  }
  function stopOverlay() {
    data.value.overlay = null;
    void persist();
  }

  // --- Export / import (sauvegarde, envoi à un autre appareil) ---
  async function exportJson(): Promise<string> {
    const images: Record<string, string> = {};
    for (const s of Object.values(data.value.screens)) {
      for (const img of s.images) {
        const blob = await getImage(img.id).catch(() => undefined);
        if (blob) images[img.id] = await blobToDataUrl(blob);
      }
    }
    return JSON.stringify(buildExport(data.value, images));
  }

  async function importJson(text: string): Promise<number> {
    const { state, images } = parseExport(text);
    const known = new Set(Object.values(data.value.screens).flatMap((s) => s.images.map((i) => i.id)));
    let added = 0;
    for (const [id, dataUrl] of Object.entries(images)) {
      if (known.has(id)) continue;
      await putImage(id, await dataUrlToBlob(dataUrl));
      added++;
    }
    data.value = mergeMaquettes(data.value, state);
    await Promise.all(Object.keys(images).map(readUrl));
    await persist();
    return added;
  }

  return {
    data,
    loaded,
    urls,
    progress,
    overlay,
    overlayMaquette,
    load,
    screen,
    maquettes,
    setStatus,
    cycleStatus,
    setNotes,
    addImages,
    renameImage,
    removeImage,
    moveImage,
    startOverlay,
    updateOverlay,
    stepOverlay,
    stopOverlay,
    exportJson,
    importJson,
  };
});
