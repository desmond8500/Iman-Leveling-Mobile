/** Vidéos de l'utilisateur : liens YouTube (lus en ligne) et fichiers gardés sur l'appareil (hors ligne). */
export interface YoutubeVideo {
  id: string;
  kind: 'youtube';
  title: string;
  addedAt: number;
  youtubeId: string;
  short: boolean;
}

export interface FileVideo {
  id: string;
  kind: 'file';
  title: string;
  addedAt: number;
  size: number;
  /** Durée en secondes (0 si inconnue). */
  duration: number;
  /** Vignette (data URL JPEG), vide si elle n'a pas pu être tirée de la vidéo. */
  poster: string;
}

export type VideoItem = YoutubeVideo | FileVideo;

export type VideoLink =
  | { type: 'youtube'; youtubeId: string; short: boolean }
  | { type: 'direct'; url: string }
  | { type: 'invalid'; reason: string };

const YT_ID = /^[\w-]{11}$/;
const YT_HOSTS = ['youtube.com', 'youtube-nocookie.com', 'youtu.be'];

/** Reconnaît un lien collé : vidéo ou Short YouTube, ou adresse directe d'un fichier vidéo. */
export function parseVideoLink(raw: string): VideoLink {
  let url: URL;
  const text = raw.trim();
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
  } catch {
    return { type: 'invalid', reason: 'Ce lien n’est pas valide.' };
  }
  const host = url.hostname.toLowerCase();
  const yt = YT_HOSTS.find((h) => host === h || host.endsWith(`.${h}`));
  if (yt) {
    const parts = url.pathname.split('/').filter(Boolean);
    const short = parts[0] === 'shorts';
    const id = yt === 'youtu.be' ? parts[0] : ['shorts', 'embed', 'live', 'v'].includes(parts[0]) ? parts[1] : url.searchParams.get('v');
    return id && YT_ID.test(id)
      ? { type: 'youtube', youtubeId: id, short }
      : { type: 'invalid', reason: 'Ce lien YouTube ne mène pas à une vidéo (chaîne ou playlist ?).' };
  }
  // Un lien http serait bloqué : l'app tourne en https.
  if (url.protocol !== 'https:' || !host.includes('.')) return { type: 'invalid', reason: 'Le lien doit commencer par https://' };
  return { type: 'direct', url: url.href };
}

export const youtubeWatchUrl = (v: Pick<YoutubeVideo, 'youtubeId' | 'short'>) =>
  v.short ? `https://www.youtube.com/shorts/${v.youtubeId}` : `https://www.youtube.com/watch?v=${v.youtubeId}`;
export const youtubeEmbedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0&fs=0`;
export const youtubeThumbUrl = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/** Titre lisible à partir d'un nom de fichier ou d'une adresse. */
export function titleFromPath(path: string): string {
  let name = path.split(/[?#]/)[0].split('/').pop() ?? '';
  try {
    name = decodeURIComponent(name);
  } catch {
    // Nom mal encodé : gardé tel quel.
  }
  return name.replace(/\.[a-z\d]{2,4}$/i, '').replace(/[_\s]+/g, ' ').trim() || 'Vidéo';
}

export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  const mmss = [Math.floor((s % 3600) / 60), s % 60];
  const h = Math.floor(s / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(mmss[0])}:${pad(mmss[1])}` : `${mmss[0]}:${pad(mmss[1])}`;
}

/** Relit la liste enregistrée en écartant les entrées abîmées. */
export function normalizeVideos(raw: unknown): VideoItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((v): VideoItem[] => {
    if (!v || typeof v !== 'object' || typeof v.id !== 'string' || typeof v.title !== 'string') return [];
    const base = { id: v.id, title: v.title, addedAt: Number(v.addedAt) || 0 };
    if (v.kind === 'youtube' && typeof v.youtubeId === 'string' && YT_ID.test(v.youtubeId))
      return [{ ...base, kind: 'youtube', youtubeId: v.youtubeId, short: v.short === true }];
    if (v.kind === 'file')
      return [{ ...base, kind: 'file', size: Number(v.size) || 0, duration: Number(v.duration) || 0, poster: typeof v.poster === 'string' ? v.poster : '' }];
    return [];
  });
}
