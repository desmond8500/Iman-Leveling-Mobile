/**
 * Gestion des maquettes du Parcours : chaque écran du jeu a ses maquettes (images de référence),
 * un statut d'intégration et des notes. Les maquettes viennent de deux sources :
 * - le dépôt : `src/assets/maquettes/<écran>/<nom>.webp`, livrées avec l'application ;
 * - l'appareil : images importées depuis la page « Maquettes », gardées en local.
 *
 * Ce module ne contient que des fonctions pures (testées) ; le stockage est dans le store.
 */

export type MaquetteStatus = 'a-faire' | 'en-cours' | 'integree';
export type OverlayMode = 'fondu' | 'rideau';
export type OverlayFit = 'cover' | 'contain' | 'fill';

export const MAQUETTE_STATUSES: Array<{ v: MaquetteStatus; label: string }> = [
  { v: 'a-faire', label: 'À faire' },
  { v: 'en-cours', label: 'En cours' },
  { v: 'integree', label: 'Intégrée' },
];
export const OVERLAY_FITS: Array<{ v: OverlayFit; label: string }> = [
  { v: 'cover', label: 'Remplir' },
  { v: 'contain', label: 'Entière' },
  { v: 'fill', label: 'Étirer' },
];

/** Image importée sur l'appareil (le fichier lui-même est stocké à part, sous son id). */
export interface DeviceMaquette {
  id: string;
  name: string;
  addedAt: number;
}

/** Maquette affichable, quelle que soit sa source. */
export interface Maquette {
  id: string;
  name: string;
  source: 'depot' | 'appareil';
  url: string;
}

export interface ScreenMaquettes {
  status: MaquetteStatus;
  notes: string;
  images: DeviceMaquette[];
}

export interface OverlayState {
  screen: string;
  image: string;
  mode: OverlayMode;
  opacity: number;
  /** Position du rideau en % depuis la gauche (mode « rideau »). */
  split: number;
  fit: OverlayFit;
  visible: boolean;
}

export interface MaquettesState {
  version: 1;
  screens: Record<string, ScreenMaquettes>;
  overlay: OverlayState | null;
}

export const NOTES_MAX = 2000;
export const NAME_MAX = 80;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

export const emptyScreen = (): ScreenMaquettes => ({ status: 'a-faire', notes: '', images: [] });
export const defaultMaquettes = (): MaquettesState => ({ version: 1, screens: {}, overlay: null });

export function isStatus(v: unknown): v is MaquetteStatus {
  return MAQUETTE_STATUSES.some((s) => s.v === v);
}

/** Statut suivant (À faire → En cours → Intégrée → À faire). */
export function nextStatus(s: MaquetteStatus): MaquetteStatus {
  const i = MAQUETTE_STATUSES.findIndex((x) => x.v === s);
  return MAQUETTE_STATUSES[(i + 1) % MAQUETTE_STATUSES.length].v;
}

export const statusLabel = (s: MaquetteStatus) => MAQUETTE_STATUSES.find((x) => x.v === s)?.label ?? s;

/** Nom lisible tiré d'un nom de fichier : « 02-salon_nuit.webp » → « 02 salon nuit ». */
export function cleanName(file: string): string {
  const base = file.split(/[\\/]/).pop() ?? file;
  const name = base
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (name || 'Maquette').slice(0, NAME_MAX);
}

function normalizeScreen(raw: unknown): ScreenMaquettes {
  if (!isObj(raw)) return emptyScreen();
  const seen = new Set<string>();
  const images: DeviceMaquette[] = [];
  for (const img of Array.isArray(raw.images) ? raw.images : []) {
    if (!isObj(img) || typeof img.id !== 'string' || !img.id || seen.has(img.id)) continue;
    seen.add(img.id);
    images.push({
      id: img.id,
      name: typeof img.name === 'string' && img.name.trim() ? img.name.trim().slice(0, NAME_MAX) : 'Maquette',
      addedAt: num(img.addedAt, 0),
    });
  }
  return {
    status: isStatus(raw.status) ? raw.status : 'a-faire',
    notes: typeof raw.notes === 'string' ? raw.notes.slice(0, NOTES_MAX) : '',
    images,
  };
}

function normalizeOverlay(raw: unknown): OverlayState | null {
  if (!isObj(raw) || typeof raw.screen !== 'string' || typeof raw.image !== 'string' || !raw.screen || !raw.image) return null;
  return {
    screen: raw.screen,
    image: raw.image,
    mode: raw.mode === 'rideau' ? 'rideau' : 'fondu',
    opacity: clamp(num(raw.opacity, 0.5), 0.05, 1),
    split: clamp(num(raw.split, 50), 0, 100),
    fit: OVERLAY_FITS.some((f) => f.v === raw.fit) ? (raw.fit as OverlayFit) : 'cover',
    visible: raw.visible !== false,
  };
}

/** Remet d'aplomb des données lues sur l'appareil ou importées (jamais d'exception). */
export function normalizeMaquettes(raw: unknown): MaquettesState {
  if (!isObj(raw)) return defaultMaquettes();
  const screens: Record<string, ScreenMaquettes> = {};
  if (isObj(raw.screens)) {
    for (const [id, s] of Object.entries(raw.screens)) {
      if (/^[a-z0-9-]{1,40}$/.test(id)) screens[id] = normalizeScreen(s);
    }
  }
  return { version: 1, screens, overlay: normalizeOverlay(raw.overlay) };
}

export const newOverlay = (screen: string, image: string): OverlayState => ({
  screen,
  image,
  mode: 'fondu',
  opacity: 0.5,
  split: 50,
  fit: 'cover',
  visible: true,
});

/**
 * Regroupe les fichiers du dépôt par écran. Les chemins viennent de `import.meta.glob`, ex.
 * `/src/assets/maquettes/maison/01-rdc.webp` → écran « maison ». Un fichier posé directement
 * dans `maquettes/` (sans dossier d'écran) est ignoré. Tri par nom de fichier.
 */
export function groupRepoMaquettes(files: Record<string, string>): Record<string, Maquette[]> {
  const out: Record<string, Array<Maquette & { file: string }>> = {};
  for (const [path, url] of Object.entries(files)) {
    const m = /maquettes\/([a-z0-9-]+)\/(.+)$/i.exec(path.replace(/\\/g, '/'));
    if (!m) continue;
    const screen = m[1].toLowerCase();
    (out[screen] ??= []).push({ id: `depot:${screen}/${m[2]}`, name: cleanName(m[2]), source: 'depot', url, file: m[2] });
  }
  const sorted: Record<string, Maquette[]> = {};
  for (const [screen, list] of Object.entries(out)) {
    sorted[screen] = list
      .sort((a, b) => a.file.localeCompare(b.file, 'fr', { numeric: true }))
      .map(({ file: _file, ...rest }) => rest);
  }
  return sorted;
}

/** Avancement : combien d'écrans sont intégrés, en cours, et combien ont au moins une maquette. */
export function maquettesProgress(
  state: MaquettesState,
  screenIds: string[],
  repo: Record<string, Maquette[]> = {},
): { total: number; done: number; inProgress: number; withMaquette: number; percent: number } {
  let done = 0;
  let inProgress = 0;
  let withMaquette = 0;
  for (const id of screenIds) {
    const s = state.screens[id] ?? emptyScreen();
    if (s.status === 'integree') done++;
    else if (s.status === 'en-cours') inProgress++;
    if (s.images.length + (repo[id]?.length ?? 0) > 0) withMaquette++;
  }
  const total = screenIds.length;
  return { total, done, inProgress, withMaquette, percent: total ? Math.round((done / total) * 100) : 0 };
}

/** Taille d'une image ramenée à `max` px sur son plus grand côté (sans l'agrandir). */
export function fitWithin(w: number, h: number, max: number): { w: number; h: number } {
  if (w <= 0 || h <= 0) return { w: 0, h: 0 };
  const k = Math.min(1, max / Math.max(w, h));
  return { w: Math.round(w * k), h: Math.round(h * k) };
}

/** Écran correspondant à une adresse (le préfixe le plus long gagne). */
export function screenForPath<T extends { id: string; match: string[] }>(path: string, screens: T[]): T | null {
  let best: T | null = null;
  let bestLen = -1;
  const clean = path.replace(/[?#].*$/, '').replace(/\/+$/, '') || '/';
  for (const s of screens) {
    for (const m of s.match) {
      const p = m.replace(/\/+$/, '');
      const hit = m.endsWith('/') ? clean.startsWith(`${p}/`) : clean === p;
      if (hit && p.length > bestLen) {
        best = s;
        bestLen = p.length;
      }
    }
  }
  return best;
}

/** Fichier d'échange (sauvegarde ou partage) : métadonnées + images en data URL. */
export interface MaquettesExport {
  app: 'iman-leveling';
  kind: 'maquettes';
  version: 1;
  exportedAt: string;
  state: MaquettesState;
  images: Record<string, string>;
}

export function buildExport(state: MaquettesState, images: Record<string, string>, now = new Date()): MaquettesExport {
  return { app: 'iman-leveling', kind: 'maquettes', version: 1, exportedAt: now.toISOString(), state: { ...state, overlay: null }, images };
}

/** Lit un fichier d'export ; lève une erreur lisible s'il n'en est pas un. */
export function parseExport(text: string): { state: MaquettesState; images: Record<string, string> } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Ce fichier n’est pas un export de maquettes (JSON illisible).');
  }
  if (!isObj(raw) || raw.kind !== 'maquettes' || !isObj(raw.state)) throw new Error('Ce fichier n’est pas un export de maquettes.');
  const state = normalizeMaquettes(raw.state);
  state.overlay = null;
  const images: Record<string, string> = {};
  const src = isObj(raw.images) ? raw.images : {};
  for (const s of Object.values(state.screens)) {
    s.images = s.images.filter((img) => {
      const data = src[img.id];
      if (typeof data !== 'string' || !/^data:image\/(webp|png|jpe?g|gif);base64,/.test(data)) return false;
      images[img.id] = data;
      return true;
    });
  }
  return { state, images };
}

/**
 * Fusionne un import dans l'état actuel : les images s'ajoutent (sans doublon d'id), le statut
 * importé ne remplace que « À faire », les notes ne remplacent que des notes vides.
 */
export function mergeMaquettes(current: MaquettesState, incoming: MaquettesState): MaquettesState {
  const screens: Record<string, ScreenMaquettes> = {};
  for (const id of new Set([...Object.keys(current.screens), ...Object.keys(incoming.screens)])) {
    const a = current.screens[id] ?? emptyScreen();
    const b = incoming.screens[id] ?? emptyScreen();
    const ids = new Set(a.images.map((i) => i.id));
    screens[id] = {
      status: a.status === 'a-faire' ? b.status : a.status,
      notes: a.notes.trim() ? a.notes : b.notes,
      images: [...a.images, ...b.images.filter((i) => !ids.has(i.id))],
    };
  }
  return { version: 1, screens, overlay: current.overlay };
}

export function newMaquetteId(now = Date.now(), rnd = Math.random()): string {
  return `m${now.toString(36)}${Math.floor(rnd * 1e8).toString(36)}`;
}
