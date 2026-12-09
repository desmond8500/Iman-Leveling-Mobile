/**
 * Images du jeu (sprites, fonds, interface) : classement, qualité de résolution et contrôle d'un
 * remplacement. Fonctions pures, testées ; le stockage et l'interception sont dans
 * `src/services/artOverrides.ts`.
 */

export type ArtKind = 'fond' | 'sprite' | 'interface';
export type ArtQuality = 'bonne' | 'moyenne' | 'faible';

export interface ArtCategory {
  /** Dossier sous `src/assets/` ('' = racine). */
  id: string;
  label: string;
}

/** Ordre d'affichage des dossiers ; un dossier absent de la liste tombe dans « Divers ». */
export const ART_CATEGORIES: ArtCategory[] = [
  { id: 'home', label: 'Écran d’accueil' },
  { id: 'characters', label: 'Héros' },
  { id: 'npcs', label: 'Personnages' },
  { id: 'house', label: 'Maison (R+1)' },
  { id: 'maison', label: 'Maison (pièces, façade)' },
  { id: 'world', label: 'Carte du monde' },
  { id: 'world/elements', label: 'Carte du monde : bâtiments et décor' },
  { id: 'ville', label: 'Ville Lumière' },
  { id: 'anim', label: 'Animations' },
  { id: 'planche-place', label: 'Planche « place urbaine »' },
  { id: 'ui', label: 'Interface' },
  { id: '', label: 'Divers' },
];

/** Taille conseillée (plus grand côté, en pixels) selon le genre d'image. */
export const RECOMMENDED: Record<ArtKind, number> = { fond: 1920, sprite: 256, interface: 192 };
export const KIND_LABEL: Record<ArtKind, string> = { fond: 'Fond', sprite: 'Sprite', interface: 'Interface' };
export const QUALITY_LABEL: Record<ArtQuality, string> = { bonne: 'Bonne', moyenne: 'Moyenne', faible: 'Faible' };

/** « ../assets/world/elements/arbre.webp » → « world/elements/arbre.webp ». */
export function artPath(globKey: string): string {
  const m = /assets\/(.+)$/.exec(globKey.replace(/\\/g, '/'));
  return m ? m[1] : globKey;
}

export function artFolder(path: string): string {
  const i = path.lastIndexOf('/');
  return i < 0 ? '' : path.slice(0, i);
}

export function artFileName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1);
}

/** Nom lisible : « walk-down-0.webp » → « walk down 0 ». */
export function artLabel(path: string): string {
  return artFileName(path).replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim() || path;
}

export function categoryOf(path: string): ArtCategory {
  const folder = artFolder(path);
  return ART_CATEGORIES.find((c) => c.id === folder) ?? ART_CATEGORIES[ART_CATEGORIES.length - 1];
}

/**
 * Genre d'image : l'interface d'après son dossier ou son nom (boutons, icônes, cadres…),
 * un fond dès que l'image est grande, sinon un sprite.
 */
export function kindOf(path: string, w: number, h: number): ArtKind {
  const folder = artFolder(path);
  const name = artFileName(path);
  if (folder === 'ui' || /^(bouton|icone|ico|cadre|carte|panneau|pin|bulle)-/.test(name) || /logo/.test(name)) return 'interface';
  if (Math.max(w, h) >= 800) return 'fond';
  return 'sprite';
}

/** Qualité de résolution par rapport à la taille conseillée. */
export function artQuality(path: string, w: number, h: number): { kind: ArtKind; recommended: number; ratio: number; level: ArtQuality } {
  const kind = kindOf(path, w, h);
  const recommended = RECOMMENDED[kind];
  const ratio = recommended ? Math.max(w, h) / recommended : 1;
  const level: ArtQuality = ratio >= 1 ? 'bonne' : ratio >= 0.6 ? 'moyenne' : 'faible';
  return { kind, recommended, ratio, level };
}

/** Contrôle d'un remplacement : avertissements si les proportions changent ou si l'image est moins fine. */
export function checkReplacement(orig: { w: number; h: number }, next: { w: number; h: number }): string[] {
  const warnings: string[] = [];
  if (!next.w || !next.h) return ['L’image choisie est vide.'];
  if (orig.w && orig.h) {
    const a = orig.w / orig.h;
    const b = next.w / next.h;
    if (Math.abs(a - b) / a > 0.02) {
      warnings.push(
        `Les proportions changent (${orig.w}×${orig.h} → ${next.w}×${next.h}) : l’image sera étirée ou décalée dans le jeu. Garde le même rapport largeur/hauteur.`,
      );
    }
    if (next.w * next.h < orig.w * orig.h) warnings.push('La nouvelle image est moins grande que l’originale : elle sera moins nette.');
  }
  return warnings;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} o`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} Ko`;
  return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`;
}

/** Remplacement gardé sur l'appareil (le fichier est stocké à part sous le chemin de l'image). */
export interface ArtOverride {
  name: string;
  w: number;
  h: number;
  size: number;
  type: string;
  addedAt: number;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);

export function normalizeOverrides(raw: unknown): Record<string, ArtOverride> {
  const out: Record<string, ArtOverride> = {};
  if (!isObj(raw)) return out;
  for (const [path, v] of Object.entries(raw)) {
    if (!isObj(v) || !/^[\w./-]+\.(webp|png|jpe?g)$/i.test(path) || path.includes('..')) continue;
    out[path] = {
      name: typeof v.name === 'string' ? v.name.slice(0, 120) : '',
      w: n(v.w),
      h: n(v.h),
      size: n(v.size),
      type: typeof v.type === 'string' ? v.type : '',
      addedAt: n(v.addedAt),
    };
  }
  return out;
}

/** Format attendu par le fichier d'origine (pour l'export vers le dépôt). */
export function mimeForPath(path: string): 'image/webp' | 'image/png' | 'image/jpeg' {
  if (/\.png$/i.test(path)) return 'image/png';
  if (/\.jpe?g$/i.test(path)) return 'image/jpeg';
  return 'image/webp';
}
