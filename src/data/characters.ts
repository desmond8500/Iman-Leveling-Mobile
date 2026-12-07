/**
 * Personnages jouables dessinés (planche « Ahmed, Aïcha, Youssef, Fatima »).
 * Chaque pose est une image détourée, alignée aux pieds sur un cadre commun de 76 × 116.
 */
export type CharacterPose = 'idle' | 'back' | 'happy' | 'portrait' | 'card';
/** Direction de la marche, à l'écran. */
export type Heading = 'up' | 'down' | 'left' | 'right';

/** Cadre commun des poses en pied des personnages jouables (les portraits sont carrés). */
export const CHAR_W = 76;
export const CHAR_H = 116;
/** Cadre commun des poses en pied des héros (planche « sprites des quatre héros »). */
export const HERO_W = 110;
export const HERO_H = 130;
/** Cadre commun des poses en pied des PNJ. */
export const NPC_W = 110;
export const NPC_H = 210;

const FILES = import.meta.glob('../assets/characters/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const NPC_FILES = import.meta.glob('../assets/npcs/*.webp', { eager: true, import: 'default' }) as Record<string, string>;

/** Adresse de l'image d'une pose ; repli sur Ahmed si le personnage est inconnu. */
export function characterImage(id: string, pose: CharacterPose): string {
  return FILES[`../assets/characters/${id}-${pose}.webp`] ?? FILES[`../assets/characters/ahmed-${pose}.webp`];
}

/** Grande illustration du personnage pour l'écran de choix. */
export const characterCard = (id: string): string => characterImage(id, 'card');

/** Couleurs de la carte de chaque héros sur l'écran de choix. */
export const CARD_THEMES: Record<string, { light: string; dark: string; plate: string }> = {
  ahmed: { light: '#7fe05a', dark: '#2a9a3a', plate: '#17692b' },
  aicha: { light: '#c592f0', dark: '#7a3cc2', plate: '#4a2382' },
  youssef: { light: '#ffd766', dark: '#e3970f', plate: '#6e450a' },
  fatima: { light: '#6cc0ff', dark: '#1d6cd4', plate: '#103e8a' },
};

/** Ce qu'un composant doit savoir pour dessiner un personnage, joueur ou PNJ. */
export interface SpriteSet {
  w: number;
  h: number;
  idle: string;
  /** Les deux images de la marche. */
  walk: [string, string];
  /** Tourné de profil (vers `turnedFaces`). */
  turned: string;
  /** Sens vers lequel regardent les poses de profil : -1 gauche, 1 droite. */
  turnedFaces: -1 | 1;
  back: string;
  happy: string;
  portrait: string;
  /** Marche dans les quatre directions, quatre images chacune (héros seulement). */
  walkDirs?: Record<Heading, string[]>;
  /** Pose quand le personnage parle (PNJ de la planche des personnages secondaires). */
  talk?: string;
  /** Portraits selon l'humeur (PNJ de la planche des personnages secondaires). */
  moods?: Partial<Record<'heureux' | 'reflechi' | 'surpris' | 'inquiet' | 'sourire', string>>;
}

/** Images d'un personnage jouable ou d'un PNJ, selon son identifiant. */
export function spriteSet(id: string): SpriteSet {
  const npc = (pose: string) => NPC_FILES[`../assets/npcs/${id}-${pose}.webp`];
  if (npc('attendre')) {
    // Personnages secondaires : vues, poses d'action et expressions ; marche dessinée vers la droite.
    const walk = [0, 1, 2, 3].map((i) => npc(`walk-${i}`));
    return {
      w: NPC_W,
      h: NPC_H,
      idle: npc('front'),
      walk: [walk[0], walk[2]],
      turned: npc('three'),
      turnedFaces: -1,
      back: npc('back') ?? npc('front'),
      happy: npc('attendre'),
      portrait: npc('portrait'),
      talk: npc('parler'),
      moods: { heureux: npc('heureux'), reflechi: npc('reflechi'), surpris: npc('surpris'), inquiet: npc('inquiet'), sourire: npc('sourire') },
    };
  }
  if (npc('front')) {
    return {
      w: NPC_W,
      h: NPC_H,
      idle: npc('front'),
      walk: [npc('three') ?? npc('front'), npc('front')],
      turned: npc('three') ?? npc('front'),
      turnedFaces: 1,
      back: npc('front'),
      happy: npc('front'),
      portrait: npc('portrait'),
    };
  }
  const img = (pose: CharacterPose) => characterImage(id, pose);
  const hero = (name: string) => FILES[`../assets/characters/${id}-${name}.webp`] ?? FILES[`../assets/characters/ahmed-${name}.webp`];
  const dir = (d: Heading) => [0, 1, 2, 3].map((i) => hero(`walk-${d}-${i}`));
  const walkDirs: Record<Heading, string[]> = { up: dir('up'), down: dir('down'), left: dir('left'), right: dir('right') };
  return {
    w: HERO_W,
    h: HERO_H,
    idle: img('idle'),
    walk: [walkDirs.right[0], walkDirs.right[2]],
    turned: walkDirs.right[0],
    turnedFaces: 1,
    back: img('back'),
    happy: img('happy'),
    portrait: img('portrait'),
    walkDirs,
  };
}

export interface CharacterBio {
  /** Petite présentation affichée sur l'écran de choix. */
  text: string;
  /** Trois qualités mises en avant (purement descriptives, sans effet sur le jeu). */
  traits: Array<{ label: string; icon: 'book' | 'heart' | 'star' | 'moon' | 'gift' | 'school' | 'time' | 'chat' | 'leaf' | 'people' }>;
}

export const CHARACTER_BIOS: Record<string, CharacterBio> = {
  ahmed: {
    text: 'Un jeune musulman curieux, prêt à apprendre et à aider les autres.',
    traits: [
      { label: 'Apprentissage', icon: 'book' },
      { label: 'Aide aux autres', icon: 'people' },
      { label: 'Détermination', icon: 'star' },
    ],
  },
  aicha: {
    text: 'Douce et patiente, elle aime réciter les invocations du matin et du soir.',
    traits: [
      { label: 'Patience', icon: 'time' },
      { label: 'Invocation', icon: 'moon' },
      { label: 'Bienveillance', icon: 'heart' },
    ],
  },
  youssef: {
    text: 'Studieux et posé, il ne se sépare jamais de son Coran et adore les hadiths.',
    traits: [
      { label: 'Savoir', icon: 'school' },
      { label: 'Récitation', icon: 'book' },
      { label: 'Sagesse', icon: 'star' },
    ],
  },
  fatima: {
    text: 'Généreuse et souriante, elle veille à ne manquer aucune prière.',
    traits: [
      { label: 'Générosité', icon: 'gift' },
      { label: 'Constance', icon: 'leaf' },
      { label: 'Gratitude', icon: 'chat' },
    ],
  },
};
