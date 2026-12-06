export interface Avatar {
  id: string;
  emoji: string;
  label: string;
  /** Couleur dominante du personnage (fonds de sélection). */
  color: string;
}

/** Personnages proposés pour le parcours (choix purement visuel). */
export const AVATARS: readonly Avatar[] = [
  { id: 'ahmed', emoji: '🧢', label: 'Ahmed', color: '#2f9a4a' },
  { id: 'aicha', emoji: '🧕', label: 'Aïcha', color: '#d94fb0' },
  { id: 'youssef', emoji: '🤓', label: 'Youssef', color: '#6a8fd8' },
  { id: 'fatima', emoji: '🧕', label: 'Fatima', color: '#3fbf55' },
];

export const DEFAULT_AVATAR = AVATARS[0].id;

/** Anciens personnages (avant 0.7.0) : on garde le choix du joueur en le rapprochant du nouveau. */
const LEGACY: Record<string, string> = {
  marcheur: 'ahmed',
  voyageur: 'ahmed',
  frere: 'youssef',
  etudiant: 'youssef',
  sage: 'youssef',
  soeur: 'aicha',
};

/** Renvoie un identifiant d'avatar valide (le défaut si la valeur est inconnue). */
export function sanitizeAvatar(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_AVATAR;
  if (AVATARS.some((a) => a.id === raw)) return raw;
  return LEGACY[raw] ?? DEFAULT_AVATAR;
}

export function avatarEmoji(id: string): string {
  return (AVATARS.find((a) => a.id === id) ?? AVATARS[0]).emoji;
}

/** Longueur maximale du nom du joueur (comme sur les vieilles consoles). */
export const PLAYER_NAME_MAX = 10;

/** Nom du joueur nettoyé : texte, espaces réduits, 10 caractères au plus ; '' si absent. */
export function sanitizePlayerName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return Array.from(raw.replace(/\s+/g, ' ').trim()).slice(0, PLAYER_NAME_MAX).join('').trim();
}

/** Vrai si la valeur enregistrée correspond à un personnage déjà choisi. */
export function isKnownAvatar(raw: unknown): boolean {
  return typeof raw === 'string' && (AVATARS.some((a) => a.id === raw) || raw in LEGACY);
}
