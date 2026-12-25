/** Fichiers vidéo gardés sur l'appareil (IndexedDB), téléchargement d'un lien direct et vignette. */
const DB = 'iman-videos';
const STORE = 'files';
let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('Stockage des vidéos indisponible sur cet appareil.'));
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('Stockage des vidéos indisponible.'));
    };
  });
  return dbPromise;
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = run(t.objectStore(STORE));
    // On attend la fin de la transaction : un manque de place n'est signalé qu'à ce moment.
    t.oncomplete = () => resolve(req.result);
    t.onabort = () =>
      reject(new Error(t.error?.name === 'QuotaExceededError' ? 'Pas assez de place sur l’appareil pour cette vidéo.' : 'La vidéo n’a pas pu être enregistrée.'));
  });
}

export async function saveVideoFile(id: string, blob: Blob): Promise<void> {
  // Demande au navigateur de ne pas effacer les vidéos quand la place manque.
  await navigator.storage?.persist?.().catch(() => false);
  await tx('readwrite', (s) => s.put(blob, id));
}
export const getVideoFile = (id: string) => tx<Blob | undefined>('readonly', (s) => s.get(id) as IDBRequest<Blob | undefined>);
export const removeVideoFile = (id: string) => tx('readwrite', (s) => s.delete(id));
export const videoFileIds = async () => (await tx('readonly', (s) => s.getAllKeys())).map(String);

const FLUSH = 16 * 1024 * 1024;

/** Télécharge un fichier vidéo ; `onProgress` reçoit une part de 0 à 1, ou null si la taille est inconnue. */
export async function downloadVideo(url: string, signal: AbortSignal, onProgress: (part: number | null) => void): Promise<Blob> {
  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (err) {
    if (signal.aborted) throw err;
    throw new Error('Téléchargement impossible : pas de connexion, ou ce site ne l’autorise pas depuis une app. Télécharge le fichier dans ton navigateur, puis importe-le.');
  }
  if (!res.ok) throw new Error(`Le site a répondu par une erreur (${res.status}).`);
  const type = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (type && !type.startsWith('video/') && type !== 'application/octet-stream') {
    void res.body?.cancel();
    throw new Error('Ce lien ouvre une page, pas un fichier vidéo. Il faut l’adresse directe du fichier (souvent en .mp4).');
  }
  const mime = type.startsWith('video/') ? type : 'video/mp4';
  const total = Number(res.headers.get('content-length')) || 0;
  if (!res.body) return new Blob([await res.arrayBuffer()], { type: mime });

  const reader = res.body.getReader();
  let out = new Blob([], { type: mime });
  let chunks: Uint8Array<ArrayBuffer>[] = [];
  let pending = 0;
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (value) {
      chunks.push(value);
      pending += value.length;
      received += value.length;
      onProgress(total ? Math.min(1, received / total) : null);
    }
    // Regroupés dans un Blob, que le navigateur peut sortir de la mémoire vive.
    if (done || pending >= FLUSH) {
      out = new Blob([out, ...chunks], { type: mime });
      chunks = [];
      pending = 0;
    }
    if (done) return out;
  }
}

/** Vérifie que l'appareil sait lire la vidéo ; en tire la durée et une petite vignette. */
export async function inspectVideo(blob: Blob): Promise<{ duration: number; poster: string }> {
  const url = URL.createObjectURL(blob);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  const wait = (event: string, ms: number) =>
    new Promise<boolean>((resolve, reject) => {
      const timer = setTimeout(() => resolve(false), ms);
      video.addEventListener(event, () => (clearTimeout(timer), resolve(true)), { once: true });
      video.addEventListener('error', () => (clearTimeout(timer), reject(new Error('Ce fichier n’est pas une vidéo lisible par cet appareil (essaie un MP4).'))), { once: true });
    });
  try {
    const ready = wait('loadeddata', 8000);
    video.src = url;
    if (!(await ready)) return { duration: 0, poster: '' };
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const seeked = wait('seeked', 3000).catch(() => false);
    video.currentTime = Math.min(1, duration / 2);
    await seeked;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 320 / Math.max(video.videoWidth, video.videoHeight, 1));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    if (!canvas.width || !canvas.height) return { duration, poster: '' };
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    return { duration, poster: canvas.toDataURL('image/jpeg', 0.7) };
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

/** Titre d'une vidéo YouTube (service public oEmbed) ; null hors connexion. */
export async function fetchYoutubeTitle(watchUrl: string): Promise<string | null> {
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl)}`, { signal: AbortSignal.timeout(6000) });
    const data = res.ok ? await res.json() : null;
    return typeof data?.title === 'string' && data.title.trim() ? data.title.trim() : null;
  } catch {
    return null;
  }
}
