import { loadJson, saveJson } from '@/services/storage';
import { GAME_ART } from '@/data/gameArt';
import { normalizeOverrides, type ArtOverride } from '@/utils/gameArt';

/**
 * Remplacement des images du jeu sur l'appareil.
 *
 * Les fichiers choisis sont gardés tels quels (pleine résolution) dans IndexedDB, sous le chemin de
 * l'image d'origine. Au lancement, chaque adresse d'origine est associée à son remplacement et toutes
 * les façons de charger une image sont interceptées : `<img src>`, attributs `src`/`href` (SVG),
 * XHR et fetch (chargeur de Phaser). Les écrans n'ont donc rien à changer.
 */
const DB = 'iman-art';
const STORE = 'overrides';
const META_KEY = 'iman.art.overrides.v1';

/** Adresse d'origine → adresse du remplacement (object URL). */
const map = new Map<string, string>();
let meta: Record<string, ArtOverride> = {};
let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('Stockage des images indisponible sur cet appareil.'));
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('Stockage des images indisponible.'));
    };
  });
  return dbPromise;
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = run(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Erreur de stockage.'));
  });
}

const urlOf = (path: string) => GAME_ART.find((a) => a.path === path)?.url ?? null;

/** Adresse à utiliser pour une image : son remplacement s'il existe, sinon elle-même. */
export function resolveArt(url: string): string {
  return map.get(url) ?? url;
}

export const overrideMeta = () => meta;
export const overrideUrl = (path: string) => {
  const u = urlOf(path);
  return u ? map.get(u) ?? null : null;
};
export const getOverrideBlob = (path: string) => tx<Blob | undefined>('readonly', (s) => s.get(path) as IDBRequest<Blob | undefined>);

export async function setOverride(path: string, blob: Blob, info: Omit<ArtOverride, 'addedAt'>): Promise<void> {
  const url = urlOf(path);
  if (!url) throw new Error('Image inconnue.');
  await tx('readwrite', (s) => s.put(blob, path));
  const old = map.get(url);
  if (old) URL.revokeObjectURL(old);
  map.set(url, URL.createObjectURL(blob));
  meta = { ...meta, [path]: { ...info, addedAt: Date.now() } };
  await saveJson(META_KEY, meta);
}

export async function removeOverride(path: string): Promise<void> {
  await tx('readwrite', (s) => s.delete(path)).catch(() => undefined);
  const url = urlOf(path);
  const old = url ? map.get(url) : undefined;
  if (url && old) {
    URL.revokeObjectURL(old);
    map.delete(url);
  }
  const next = { ...meta };
  delete next[path];
  meta = next;
  await saveJson(META_KEY, meta);
}

let patched = false;

function patchLoaders() {
  if (patched || typeof window === 'undefined') return;
  patched = true;
  const swap = (v: unknown) => (typeof v === 'string' ? resolveArt(v) : v);

  const imgSrc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  if (imgSrc?.set && imgSrc.get) {
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      ...imgSrc,
      set(v: string) {
        imgSrc.set!.call(this, swap(v) as string);
      },
    });
  }

  const setAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name: string, value: string) {
    const n = name.toLowerCase();
    return setAttr.call(this, name, n === 'src' || n === 'href' || n === 'xlink:href' ? (swap(value) as string) : value);
  };
  const setAttrNS = Element.prototype.setAttributeNS;
  Element.prototype.setAttributeNS = function (ns: string | null, name: string, value: string) {
    return setAttrNS.call(this, ns, name, /(^|:)href$/i.test(name) ? (swap(value) as string) : value);
  };

  const open = XMLHttpRequest.prototype.open as (this: XMLHttpRequest, ...args: unknown[]) => void;
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, method: string, url: string | URL, ...rest: unknown[]) {
    return open.call(this, method, typeof url === 'string' ? resolveArt(url) : url, ...rest);
  } as typeof XMLHttpRequest.prototype.open;

  const fetchFn = window.fetch.bind(window);
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => fetchFn(typeof input === 'string' ? resolveArt(input) : input, init)) as typeof fetch;
}

/** À appeler une fois avant d'afficher l'app : lit les remplacements et installe l'interception. */
export async function installArtOverrides(): Promise<void> {
  patchLoaders();
  try {
    meta = normalizeOverrides(await loadJson<unknown>(META_KEY, null));
    for (const path of Object.keys(meta)) {
      const url = urlOf(path);
      const blob = url ? await getOverrideBlob(path).catch(() => undefined) : undefined;
      if (url && blob) map.set(url, URL.createObjectURL(blob));
      else delete meta[path];
    }
  } catch {
    // Les remplacements sont un outil de mise au point : une erreur ne doit pas bloquer l'app.
  }
}
