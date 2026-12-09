import { fitWithin } from '@/utils/maquettes';

/**
 * Images de maquettes importées sur l'appareil. Elles sont gardées dans IndexedDB (disponible
 * dans le navigateur comme dans la WebView Android) : bien plus de place que les préférences.
 * Chaque image est réduite (2000 px max sur le grand côté) et convertie en WebP avant d'être gardée.
 */
const DB = 'iman-maquettes';
const STORE = 'images';
const MAX_SIDE = 2000;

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

export const putImage = (id: string, blob: Blob) => tx('readwrite', (s) => s.put(blob, id)).then(() => undefined);
export const getImage = (id: string) => tx<Blob | undefined>('readonly', (s) => s.get(id) as IDBRequest<Blob | undefined>);
export const deleteImage = (id: string) => tx('readwrite', (s) => s.delete(id)).then(() => undefined);

function loadBitmap(src: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(src);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image illisible.'));
    };
    img.src = url;
  });
}

/** Réduit et convertit une image choisie par l'utilisateur. */
export async function compressImage(file: Blob): Promise<Blob> {
  const img = await loadBitmap(file);
  const { w, h } = fitWithin(img.naturalWidth, img.naturalHeight, MAX_SIDE);
  if (!w || !h) throw new Error('Image vide.');
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  const out = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
  // Certains navigateurs ne savent pas écrire le WebP : on garde alors l'original.
  return out && out.type === 'image/webp' ? out : file;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error ?? new Error('Lecture impossible.'));
    r.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}
