import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { zipSync } from 'fflate';
import { GAME_ART, type GameArt } from '@/data/gameArt';
import { getOverrideBlob, overrideMeta, overrideUrl, removeOverride, setOverride } from '@/services/artOverrides';
import { loadJson, saveJson } from '@/services/storage';
import { artQuality, mimeForPath, type ArtOverride, type ArtKind, type ArtQuality } from '@/utils/gameArt';

const DIMS_KEY = 'iman.art.dims.v1';

export interface Size {
  w: number;
  h: number;
}

export interface ArtItem extends GameArt {
  original: Size | null;
  override: ArtOverride | null;
  /** Taille de l'image réellement utilisée (remplacement ou originale). */
  current: Size | null;
  kind: ArtKind | null;
  quality: ArtQuality | null;
  recommended: number;
  /** Adresse affichée (le remplacement s'il existe). */
  shown: string;
}

/** Adresse de l'image d'origine qui échappe au remplacement (le fragment ne change pas le fichier lu). */
export const originalUrl = (url: string) => `${url}#original`;

export function measure(src: string): Promise<Size> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => reject(new Error('Image illisible.'));
    img.src = src;
  });
}

async function convert(blob: Blob, mime: string): Promise<Blob> {
  if (blob.type === mime) return blob;
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('Image illisible.'));
      img.src = url;
    });
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext('2d')?.drawImage(img, 0, 0);
    const out = await new Promise<Blob | null>((res) => c.toBlob(res, mime, 0.95));
    return out ?? blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Images du jeu : tailles, qualité, remplacements sur l'appareil et export vers le dépôt. */
export const useGameArtStore = defineStore('gameArt', () => {
  const dims = ref<Record<string, Size>>({});
  const overrides = ref<Record<string, ArtOverride>>({ ...overrideMeta() });
  const measuring = ref(false);
  /** Incrémenté à chaque remplacement : force le rechargement des vignettes. */
  const stamp = ref(0);

  const items = computed<ArtItem[]>(() =>
    GAME_ART.map((a) => {
      const original = dims.value[a.url] ?? null;
      const override = overrides.value[a.path] ?? null;
      const current = override ? { w: override.w, h: override.h } : original;
      const q = current ? artQuality(a.path, current.w, current.h) : null;
      return {
        ...a,
        original,
        override,
        current,
        kind: q?.kind ?? null,
        quality: q?.level ?? null,
        recommended: q?.recommended ?? 0,
        shown: override ? overrideUrl(a.path) ?? a.url : a.url,
      };
    }),
  );

  const stats = computed(() => ({
    total: items.value.length,
    replaced: items.value.filter((i) => i.override).length,
    low: items.value.filter((i) => i.quality === 'faible').length,
    medium: items.value.filter((i) => i.quality === 'moyenne').length,
    measured: items.value.filter((i) => i.original).length,
  }));

  /** Mesure toutes les images d'origine (en tâche de fond, quelques-unes à la fois, avec cache). */
  async function measureAll() {
    if (measuring.value) return;
    measuring.value = true;
    const cached = await loadJson<Record<string, Size>>(DIMS_KEY, {});
    const known: Record<string, Size> = {};
    for (const a of GAME_ART) if (cached[a.url]) known[a.url] = cached[a.url];
    dims.value = { ...known, ...dims.value };
    const todo = GAME_ART.filter((a) => !dims.value[a.url]);
    let i = 0;
    const found: Record<string, Size> = {};
    const worker = async () => {
      while (i < todo.length) {
        const a = todo[i++];
        found[a.url] = await measure(originalUrl(a.url)).catch(() => ({ w: 0, h: 0 }));
        if (Object.keys(found).length % 40 === 0) dims.value = { ...dims.value, ...found };
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    dims.value = { ...dims.value, ...found };
    await saveJson(DIMS_KEY, dims.value).catch(() => undefined);
    measuring.value = false;
  }

  async function replace(path: string, file: Blob, name: string): Promise<void> {
    const url = URL.createObjectURL(file);
    try {
      const size = await measure(url);
      await setOverride(path, file, { name, w: size.w, h: size.h, size: file.size, type: file.type });
    } finally {
      URL.revokeObjectURL(url);
    }
    overrides.value = { ...overrideMeta() };
    stamp.value++;
  }

  async function revert(path: string) {
    await removeOverride(path);
    overrides.value = { ...overrideMeta() };
    stamp.value++;
  }

  async function revertAll() {
    for (const path of Object.keys(overrides.value)) await removeOverride(path);
    overrides.value = { ...overrideMeta() };
    stamp.value++;
  }

  /**
   * Archive .zip des remplacements, rangés comme dans le dépôt (`src/assets/…`) et convertis au
   * format du fichier d'origine : la décompresser à la racine du dépôt remplace les images.
   */
  async function exportZip(): Promise<Blob> {
    const files: Record<string, Uint8Array> = {};
    for (const path of Object.keys(overrides.value)) {
      const blob = await getOverrideBlob(path);
      if (!blob) continue;
      const out = await convert(blob, mimeForPath(path));
      files[`src/assets/${path}`] = new Uint8Array(await out.arrayBuffer());
    }
    files['LISEZ-MOI.txt'] = new TextEncoder().encode(
      'Images du jeu remplacées dans Iman Leveling.\nDécompresser cette archive à la racine du dépôt Iman-Leveling-Mobile : chaque fichier remplace celui du même nom dans src/assets/.\n',
    );
    const zip = zipSync(files, { level: 0 });
    return new Blob([zip], { type: 'application/zip' });
  }

  return { dims, overrides, items, stats, measuring, stamp, measureAll, replace, revert, revertAll, exportZip };
});
