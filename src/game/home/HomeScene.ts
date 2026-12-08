import Phaser from 'phaser';
import { spriteSet } from '@/data/characters';
import { ambArt } from '@/game/city/ambience';
import { font, fitText, iconExit, iconPlay, roundBox, vGradient, wave, loadHtmlImage } from '@/game/core/canvasKit';
import { pixelRatio, type FittingScene } from '@/game/core/createGame';
import type { HomeAction, HomeCallbacks, HomeViewState } from './types';

/**
 * Écran d'accueil du parcours, dessiné avec Phaser à partir de la planche « place urbaine » :
 * décor de la ville (1670 × 588), logo, boutons, icônes, héros vu de dos, végétation et mobilier.
 * - Paysage : la ville en plein écran (la mosquée toujours visible à droite), logo et menu à gauche.
 * - Portrait : la ville en haut, cadrée sur la mosquée, un sol pavé bordé de haies en bas,
 *   le héros qui regarde la ville, puis le menu.
 * Coordonnées de la scène en pixels CSS (la caméra applique la densité de l'écran).
 */

const ART = import.meta.glob('../../assets/home/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const art = (name: string) => ART[`../../assets/home/${name}.webp`] ?? '';
const key = (name: string) => `home:${name}`;

/** Taille des images de la planche (pixels). */
const CITY = { w: 1670, h: 588 };
const LOGO = { w: 800, h: 545 };
/** Point de la ville gardé au centre en portrait (la mosquée). */
const MOSQUE_X = 1300;
/** Bassin de la fontaine dans l'image de la ville. */
const FOUNTAIN = { x: 1165, y: 450, k: 2 };
/** Jet d'eau de la fontaine (étincelles). */
const SPRAY = { x: 1165, y: 395 };
/** Altitudes des colombes (pixels de l'image de la ville). */
const BIRDS_Y = [60, 110, 35];

const IMAGES = [
  'ville',
  'logo',
  'bouton-jaune',
  'bouton-bleu',
  'piece',
  'diamant',
  'roue',
  'heros-dos',
  'arbre-1',
  'buisson-1',
  'buisson-2',
  'fleurs',
  'herbe',
  'lampadaire',
  'banniere',
  'banc',
  'dalle',
  'rocher-1',
  'rocher-2',
] as const;

type Mode = 'landscape' | 'portrait';
type Rect = { x: number; y: number; w: number; h: number };
type ButtonName = 'card' | 'hasanat' | 'places' | 'gear' | 'start' | 'settings' | 'quit';
type Img = Phaser.GameObjects.Image;
/** Élément de décor posé au sol : image, pied (x, y), hauteur affichée, balancement. */
type Prop = { name: string; x: number; y: number; h: number; sway?: number; flip?: boolean; depth?: number };

interface Layout {
  mode: Mode;
  /** Unité des traits et arrondis ; unité des textes. */
  u: number;
  fu: number;
  /** Ville : position du coin haut-gauche et échelle. */
  city: { x: number; y: number; k: number };
  /** Ciel au-dessus de la ville et sol pavé en dessous (portrait). */
  sky: Rect | null;
  ground: Rect | null;
  /** Voile sombre derrière le menu. */
  veil: Rect;
  rects: Record<ButtonName, Rect>;
  logo: Rect;
  hero: { x: number; y: number; h: number };
  props: Prop[];
}

const ACTION: Record<ButtonName, HomeAction> = {
  card: 'character',
  hasanat: 'character',
  places: 'start',
  gear: 'settings',
  start: 'start',
  settings: 'settings',
  quit: 'quit',
};
const INTRO: Record<ButtonName | 'logo' | 'hero', { dx: number; dy: number; delay: number }> = {
  card: { dx: -50, dy: 0, delay: 0.05 },
  hasanat: { dx: 50, dy: 0, delay: 0.1 },
  places: { dx: 50, dy: 0, delay: 0.15 },
  gear: { dx: 50, dy: 0, delay: 0.2 },
  logo: { dx: 0, dy: -40, delay: 0 },
  hero: { dx: -60, dy: 0, delay: 0.15 },
  start: { dx: 0, dy: 60, delay: 0.25 },
  settings: { dx: 0, dy: 60, delay: 0.33 },
  quit: { dx: 0, dy: 60, delay: 0.4 },
};
const INTRO_DUR = 0.55;
const BIRD_FRAMES = Array.from({ length: 6 }, (_, i) => ambArt(`colombe-${i}`));
const RIPPLE_FRAMES = [0, 1, 2].map((i) => ambArt(`remous-${i}`));
const SPARKS = [
  { x: 0.08, y: 0.3, s: 1, d: 0 },
  { x: 0.92, y: 0.22, s: 1.2, d: 0.7 },
  { x: 0.18, y: 0.82, s: 0.8, d: 1.3 },
  { x: 0.84, y: 0.78, s: 0.9, d: 0.4 },
  { x: 0.5, y: 0.04, s: 1.1, d: 1.8 },
  { x: 0.33, y: 0.55, s: 0.7, d: 1.1 },
  { x: 0.7, y: 0.5, s: 0.7, d: 2.2 },
];

const easeOutBack = (k: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
};
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export class HomeScene extends Phaser.Scene implements FittingScene {
  private state: HomeViewState;
  private readonly cb: HomeCallbacks;
  private alive = true;
  private built = false;

  private W = 1;
  private H = 1;
  private R = 1;
  private layout: Layout | null = null;

  private sky!: Img;
  private city!: Img;
  private ground!: Phaser.GameObjects.TileSprite;
  private veil!: Img;
  private rays!: Img;
  private glow!: Img;
  private logo!: Img;
  private hero!: Img;
  private heroShadow!: Img;
  private props: Img[] = [];
  private sparks: Img[] = [];
  private spray: Img[] = [];
  private birds: Img[] = [];
  private ripples: Img[] = [];
  private buttons = new Map<ButtonName, Img>();
  private texOf = new Map<string, string>();
  private portrait: HTMLImageElement | null = null;
  private portraitUrl = '';

  private introAt = 0;
  private pressed: ButtonName | '' = '';
  private leaving = false;

  constructor(init: { state: HomeViewState; callbacks: HomeCallbacks }) {
    super({ key: 'home' });
    this.state = init.state;
    this.cb = init.callbacks;
  }

  // =====================================================================
  // Interface pour l'application
  // =====================================================================

  setState(next: HomeViewState) {
    this.state = next;
    if (!this.built) return;
    void this.loadAvatar().then(() => {
      this.hero.setTexture(this.heroKey());
      this.relayout();
    });
  }

  fit(width: number, height: number, ratio: number) {
    this.R = ratio;
    this.W = width / ratio;
    this.H = height / ratio;
    const cam = this.cameras.main;
    cam.setSize(width, height);
    cam.setOrigin(0, 0);
    cam.setZoom(ratio);
    cam.setScroll(0, 0);
    if (this.built) this.relayout();
  }

  /** Retour sur l'écran : fondu d'entrée et éléments qui arrivent à nouveau. */
  enter() {
    this.leaving = false;
    this.pressed = '';
    if (!this.built) return;
    const cam = this.cameras.main;
    cam.resetFX();
    if (!this.state.still) cam.fadeIn(260, 8, 30, 22);
    this.introAt = this.time.now / 1000;
  }

  // =====================================================================
  // Chargement et construction
  // =====================================================================

  create() {
    this.events.once(Phaser.Scenes.Events.DESTROY, () => (this.alive = false));
    this.fit(this.scale.width, this.scale.height, pixelRatio());
    this.makeStaticTextures();
    for (const n of IMAGES) this.load.image(key(n), art(n));
    for (const u of [...BIRD_FRAMES, ...RIPPLE_FRAMES]) if (u) this.load.image(u, u);
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      void this.loadAvatar().then(() => {
        if (!this.alive) return;
        this.build();
        this.built = true;
        this.relayout();
        this.enter();
        this.cb.ready();
      });
    });
    this.load.start();
  }

  /** Portrait du héros choisi (carte du joueur) et sa pose de dos (dans le décor). */
  private async loadAvatar() {
    const set = spriteSet(this.state.avatarId);
    if (set.portrait !== this.portraitUrl) {
      const url = set.portrait;
      this.portraitUrl = url;
      const img = await loadHtmlImage(url);
      if (this.portraitUrl === url) this.portrait = img;
    }
    // Ahmed a sa pose de dos dans la planche de l'accueil ; les autres héros gardent la leur.
    if (this.state.avatarId !== 'ahmed' && set.back && !this.textures.exists(set.back)) {
      await new Promise<void>((resolve) => {
        this.load.image(set.back, set.back);
        this.load.once(Phaser.Loader.Events.COMPLETE, () => resolve());
        this.load.start();
      });
    }
  }

  private heroKey() {
    const back = spriteSet(this.state.avatarId).back;
    return this.state.avatarId !== 'ahmed' && back && this.textures.exists(back) ? back : key('heros-dos');
  }

  private makeStaticTextures() {
    const canvas = (k: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
      if (this.textures.exists(k)) return;
      const tex = this.textures.createCanvas(k, w, h);
      if (!tex) return;
      draw(tex.context);
      tex.refresh();
    };
    canvas('home:star', 32, 32, (c) => {
      c.translate(16, 16);
      c.fillStyle = '#fffbe0';
      c.shadowColor = 'rgba(255, 230, 120, 0.9)';
      c.shadowBlur = 6;
      c.beginPath();
      const k = 2.3;
      const pts = [0, -6, 1.2, -1.2, 6, 0, 1.2, 1.2, 0, 6, -1.2, 1.2, -6, 0, -1.2, -1.2];
      c.moveTo(pts[0] * k, pts[1] * k);
      for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i] * k, pts[i + 1] * k);
      c.closePath();
      c.fill();
    });
    canvas('home:rays', 512, 512, (c) => {
      const n = 14;
      const g = c.createRadialGradient(256, 256, 0, 256, 256, 256);
      g.addColorStop(0, 'rgba(255,250,210,0.95)');
      g.addColorStop(0.5, 'rgba(255,240,170,0.35)');
      g.addColorStop(1, 'rgba(255,240,170,0)');
      c.fillStyle = g;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const w = (Math.PI / n) * 0.55;
        c.beginPath();
        c.moveTo(256, 256);
        c.arc(256, 256, 256, a - w, a + w);
        c.closePath();
        c.fill();
      }
    });
    canvas('home:glow', 256, 256, (c) => {
      const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,226,90,0.85)');
      g.addColorStop(0.45, 'rgba(255,200,40,0.35)');
      g.addColorStop(1, 'rgba(255,190,30,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
    });
    canvas('home:shadow', 64, 20, (c) => {
      c.fillStyle = '#000000';
      c.beginPath();
      c.ellipse(32, 10, 31, 9, 0, 0, Math.PI * 2);
      c.fill();
    });
  }

  private build() {
    this.sky = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0).setDepth(0);
    this.city = this.add.image(0, 0, key('ville')).setDepth(1);
    for (const u of RIPPLE_FRAMES) {
      this.ripples.push(this.add.image(0, 0, this.textures.exists(u) ? u : '__DEFAULT').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(2));
    }
    for (let i = 0; i < 4; i++) this.spray.push(this.add.image(0, 0, 'home:star').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(2));
    for (let i = 0; i < 3; i++) this.birds.push(this.add.image(0, 0, BIRD_FRAMES[0]).setDepth(3));
    this.ground = this.add.tileSprite(0, 0, 16, 16, key('dalle')).setOrigin(0, 0).setDepth(4);
    this.veil = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0).setDepth(6);
    this.heroShadow = this.add.image(0, 0, 'home:shadow').setAlpha(0.3).setDepth(7);
    this.hero = this.add.image(0, 0, this.heroKey()).setOrigin(0.5, 1).setDepth(7.1);
    this.rays = this.add.image(0, 0, 'home:rays').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(8);
    this.logo = this.add.image(0, 0, key('logo')).setDepth(9);
    for (let i = 0; i < SPARKS.length; i++) this.sparks.push(this.add.image(0, 0, 'home:star').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(10));
    this.glow = this.add.image(0, 0, 'home:glow').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(11);

    const names: ButtonName[] = ['card', 'hasanat', 'places', 'gear', 'start', 'settings', 'quit'];
    for (const name of names) {
      const img = this.add.image(0, 0, '__DEFAULT').setDepth(name === 'start' ? 13 : 12);
      img.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => (this.pressed = name));
      img.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {
        if (this.pressed === name) this.pressed = '';
      });
      img.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
        if (this.pressed === name) this.act(name);
        this.pressed = '';
      });
      this.buttons.set(name, img);
    }
    // Le héros mène aussi à l'écran du personnage
    this.hero.setInteractive({ useHandCursor: true });
    this.hero.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.act('card'));
    this.input.on(Phaser.Input.Events.POINTER_UP, (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      // Relâché ailleurs que sur un bouton : rien n'est appuyé
      if (!over.length) this.pressed = '';
    });
  }

  private act(name: ButtonName) {
    if (this.leaving) return;
    const action = ACTION[name];
    if (action !== 'start' || this.state.still) {
      this.cb.action(action);
      return;
    }
    // « Commencer » : fondu de sortie, puis on part dans le jeu.
    this.leaving = true;
    const cam = this.cameras.main;
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.leaving = false;
      this.cb.action(action);
    });
    cam.fadeOut(240, 8, 30, 22);
  }

  // =====================================================================
  // Mise en page
  // =====================================================================

  private computeLayout(): Layout {
    const W = this.W;
    const H = this.H;
    const { top, bottom } = this.state.insets;

    if (W > H * 1.05) {
      // Paysage : la ville remplit l'écran, la mosquée reste visible à droite.
      const k = Math.max(H / CITY.h, W / CITY.w);
      const city = { x: Math.min(0, W - CITY.w * k), y: (H - CITY.h * k) * 0.6, k };
      const u = clamp(H / 620, 0.75, 1.5);
      const fu = u * 1.08;
      const pad = 16 * u;
      const t = top + 12 * u;
      const card: Rect = { x: pad, y: t, w: 290 * u, h: 76 * u };
      const gear: Rect = { x: W - pad - 42 * u, y: t, w: 42 * u, h: 42 * u };
      const places: Rect = { x: gear.x - 8 * u - 108 * u, y: t + 3 * u, w: 108 * u, h: 36 * u };
      const hasanat: Rect = { x: places.x - 8 * u - 136 * u, y: t + 3 * u, w: 136 * u, h: 36 * u };
      // Colonne du logo et du menu, à gauche de la mosquée
      const cx = clamp(W * 0.34, 200 * u, W - 260 * u);
      const mw = Math.min(380 * u, W * 0.42);
      const startH = 66 * u;
      const rowH = 50 * u;
      const menuH = startH + 14 * u + rowH;
      const menuBottom = H - bottom - 22 * u;
      const logoTop = card.y + card.h + 6 * u;
      const lh = Math.max(70, Math.min(H * 0.42, menuBottom - menuH - 18 * u - logoTop));
      const lw = (lh * LOGO.w) / LOGO.h;
      const startY = Math.min(logoTop + lh + 18 * u, menuBottom - menuH);
      return {
        mode: 'landscape',
        u,
        fu,
        city,
        sky: null,
        ground: null,
        veil: { x: 0, y: H * 0.55, w: W, h: H * 0.45 },
        rects: {
          card,
          hasanat,
          places,
          gear,
          start: { x: cx - mw / 2, y: startY, w: mw, h: startH },
          settings: { x: cx - mw / 2, y: startY + startH + 14 * u, w: (mw - 12 * u) / 2, h: rowH },
          quit: { x: cx + 6 * u, y: startY + startH + 14 * u, w: (mw - 12 * u) / 2, h: rowH },
        },
        logo: { x: cx - lw / 2, y: logoTop, w: lw, h: lh },
        hero: { x: Math.max(70 * u, cx - mw / 2 - 90 * u), y: H - bottom - 14 * u, h: clamp(H * 0.3, 120, 260) },
        props: [
          { name: 'arbre-1', x: 30 * u, y: H + 6 * u, h: 210 * u, sway: 1 },
          { name: 'buisson-1', x: 120 * u, y: H + 8 * u, h: 70 * u, sway: 0.6 },
          { name: 'fleurs', x: 175 * u, y: H + 10 * u, h: 64 * u, sway: 0.5 },
          { name: 'herbe', x: 230 * u, y: H + 6 * u, h: 40 * u, sway: 1.2 },
          { name: 'rocher-1', x: W - 70 * u, y: H + 6 * u, h: 64 * u },
          { name: 'buisson-2', x: W - 140 * u, y: H + 8 * u, h: 64 * u, sway: 0.6 },
          { name: 'herbe', x: W - 20 * u, y: H + 6 * u, h: 40 * u, sway: 1.2, flip: true },
        ],
      };
    }

    // Portrait : la ville en haut, cadrée sur la mosquée ; un sol pavé bordé de haies en bas.
    const u = clamp(W / 390, 0.85, 1.25);
    const fu = u;
    const side = 14 * u;
    const t = top + 12 * u;
    const chipW = 104 * u;
    const chipH = 32 * u;
    const card: Rect = { x: side, y: t, w: Math.min(232 * u, W - side * 2 - chipW - 10 * u), h: 66 * u };
    const hasanat: Rect = { x: W - side - chipW, y: t, w: chipW, h: chipH };
    const places: Rect = { x: W - side - chipW, y: t + chipH + 6 * u, w: chipW, h: chipH };
    // En portrait, la roue des réglages ferait double emploi avec le bouton « Paramètres » : elle est masquée.
    const gear: Rect = { x: W - side - 38 * u, y: t, w: 0, h: 0 };
    const mw = Math.min(W - side * 2, 380 * u);
    const mx = (W - mw) / 2;
    const rowH = 50 * u;
    const rowY = H - bottom - 20 * u - rowH;
    const startH = 64 * u;
    const startY = rowY - 12 * u - startH;
    // Sol pavé juste assez haut pour le héros ; la ville au-dessus montre la mosquée en entier.
    const seam = Math.round(startY - 66 * u);
    const k = Math.max(W / 700, (seam - (top + 240 * u)) / CITY.h, W / CITY.w);
    const cityX = clamp(W / 2 - MOSQUE_X * k, W - CITY.w * k, 0);
    const cityY = seam - CITY.h * k;
    const headerBottom = Math.max(card.y + card.h, places.y + places.h);
    let lw = Math.min(W * 0.88, 340 * u);
    let lh = (lw * LOGO.h) / LOGO.w;
    const room = seam - 60 * u - (headerBottom + 8 * u);
    if (lh > room) {
      lh = Math.max(70, room);
      lw = (lh * LOGO.w) / LOGO.h;
    }
    const hedge = seam + 16 * u;
    const hedgeProps: Prop[] = [];
    const kinds = ['buisson-1', 'fleurs', 'buisson-2', 'herbe', 'fleurs', 'buisson-1', 'herbe', 'buisson-2'];
    const step = 50 * u;
    for (let i = 0, x = -10 * u; x < W + step; i++, x += step) {
      const name = kinds[i % kinds.length];
      hedgeProps.push({ name, x, y: hedge + (i % 2) * 3 * u, h: (name === 'herbe' ? 30 : 42) * u, sway: name === 'herbe' ? 1.2 : 0.5, flip: i % 3 === 1, depth: 5 });
    }
    return {
      mode: 'portrait',
      u,
      fu,
      city: { x: cityX, y: cityY, k },
      sky: cityY > 0 ? { x: 0, y: 0, w: W, h: cityY + 2 } : null,
      ground: { x: 0, y: seam - 4, w: W, h: H - seam + 4 },
      veil: { x: 0, y: startY - 30 * u, w: W, h: H - startY + 30 * u },
      rects: {
        card,
        hasanat,
        places,
        gear,
        start: { x: mx, y: startY, w: mw, h: startH },
        settings: { x: mx, y: rowY, w: (mw - 12 * u) / 2, h: rowH },
        quit: { x: mx + (mw + 12 * u) / 2, y: rowY, w: (mw - 12 * u) / 2, h: rowH },
      },
      logo: { x: (W - lw) / 2, y: headerBottom + 8 * u, w: lw, h: lh },
      hero: { x: W * 0.24, y: startY - 8 * u, h: 104 * u },
      props: [
        { name: 'arbre-1', x: 14 * u, y: seam + 30 * u, h: 120 * u, sway: 1, depth: 5.2 },
        { name: 'lampadaire', x: W - 30 * u, y: startY - 2 * u, h: 104 * u, depth: 5.2 },
        { name: 'banc', x: W * 0.62, y: startY - 10 * u, h: 38 * u, depth: 5.1 },
        { name: 'rocher-2', x: W * 0.08, y: startY - 4 * u, h: 24 * u, depth: 5.1 },
        ...hedgeProps,
      ],
    };
  }

  /** Recalcule la mise en page et redessine ce qui a changé. */
  private relayout() {
    if (!this.built) return;
    const L = this.computeLayout();
    this.layout = L;
    const s = this.state;
    const { W } = this;
    const { u, fu } = L;
    const R = L.rects;

    // Ciel au-dessus de la ville (portrait)
    if (L.sky) {
      const sh = L.sky.h;
      this.paint('sky', this.sky, W, sh, `${Math.round(W)}x${Math.round(sh)}`, (c) => {
        c.fillStyle = vGradient(c, 0, sh, [
          [0, '#0a5fd0'],
          [1, '#0080fc'],
        ]);
        c.fillRect(0, 0, W, sh);
      });
      this.sky.setVisible(true).setPosition(0, 0);
    } else this.sky.setVisible(false);

    // Sol pavé (portrait)
    if (L.ground) {
      // Une dalle de la planche (21 × 21 pixels) répétée
      const tile = 26 * u;
      this.ground
        .setVisible(true)
        .setPosition(L.ground.x, L.ground.y)
        .setSize(L.ground.w, L.ground.h)
        .setTileScale(tile / 21, tile / 21);
    } else this.ground.setVisible(false);

    // Voile sombre derrière le menu
    const v = L.veil;
    this.paint('veil', this.veil, v.w, v.h, `${Math.round(v.w)}x${Math.round(v.h)}:${L.mode}`, (c) => {
      c.fillStyle = vGradient(c, 0, v.h, [
        [0, 'rgba(8,30,22,0)'],
        [1, L.mode === 'portrait' ? 'rgba(8,30,22,0.72)' : 'rgba(8,30,22,0.55)'],
      ]);
      c.fillRect(0, 0, v.w, v.h);
    });
    this.veil.setPosition(v.x, v.y);

    // Décor posé au sol
    for (const p of this.props) p.destroy();
    this.props = L.props.map((p) => {
      const img = this.add.image(p.x, p.y, key(p.name)).setOrigin(0.5, 1).setFlipX(!!p.flip).setDepth(p.depth ?? 5);
      img.setDisplaySize((p.h * img.frame.width) / img.frame.height, p.h);
      img.setData('prop', p);
      return img;
    });

    // Interface
    this.paint('card', this.buttons.get('card')!, R.card.w, R.card.h, `${s.name}|${s.level}|${s.xpText}|${s.xpPct}|${this.portraitUrl}|${!!this.portrait}`, (c) =>
      this.drawCard(c, R.card.w, R.card.h, u, fu),
    );
    this.paint('hasanat', this.buttons.get('hasanat')!, R.hasanat.w, R.hasanat.h, s.hasanat, (c) => this.drawChip(c, R.hasanat.w, R.hasanat.h, u, fu, 'piece', s.hasanat));
    this.paint('places', this.buttons.get('places')!, R.places.w, R.places.h, s.places, (c) => this.drawChip(c, R.places.w, R.places.h, u, fu, 'diamant', s.places));
    if (R.gear.w > 0) this.paint('gear', this.buttons.get('gear')!, R.gear.w, R.gear.h, 'roue', (c) => c.drawImage(this.source('roue'), 0, 0, R.gear.w, R.gear.h));
    this.paint('start', this.buttons.get('start')!, R.start.w, R.start.h, s.startLabel, (c) => this.drawStart(c, R.start.w, R.start.h, fu, s.startLabel));
    this.paint('settings', this.buttons.get('settings')!, R.settings.w, R.settings.h, 'Paramètres', (c) =>
      this.drawBlue(c, R.settings.w, R.settings.h, u, fu, 'Paramètres', 'gear'),
    );
    this.paint('quit', this.buttons.get('quit')!, R.quit.w, R.quit.h, 'Quitter', (c) => this.drawBlue(c, R.quit.w, R.quit.h, u, fu, 'Quitter', 'exit'));

    // Zones à toucher à la nouvelle taille
    for (const [name, img] of this.buttons) {
      img.removeInteractive();
      const r = R[name];
      img.setVisible(r.w > 0);
      if (name !== 'hasanat' && name !== 'places' && r.w > 0) img.setInteractive({ useHandCursor: true });
    }
    this.hero.removeInteractive();
    this.hero.setInteractive({ useHandCursor: true });
    this.update(this.time.now);
  }

  private source(name: string): CanvasImageSource & { width: number; height: number } {
    return this.textures.get(key(name)).getSourceImage() as CanvasImageSource & { width: number; height: number };
  }

  /**
   * Dessine une texture de `w × h` pixels CSS à la densité de l'écran et la pose sur `img`.
   * `sig` résume le contenu : la texture n'est redessinée que s'il change.
   */
  private paint(name: string, img: Img, w: number, h: number, sig: string, draw: (c: CanvasRenderingContext2D) => void) {
    const R = this.R;
    const k = `home:${name}:${Math.round(w * R)}x${Math.round(h * R)}:${sig}`;
    if (!this.textures.exists(k)) {
      const tex = this.textures.createCanvas(k, Math.max(1, Math.round(w * R)), Math.max(1, Math.round(h * R)));
      if (!tex) return;
      const c = tex.context;
      c.save();
      c.scale(R, R);
      draw(c);
      c.restore();
      tex.refresh();
    }
    img.setTexture(k).setDisplaySize(w, h);
    const prev = this.texOf.get(name);
    this.texOf.set(name, k);
    if (prev && prev !== k && this.textures.exists(prev)) this.textures.remove(prev);
  }

  // =====================================================================
  // Dessin des éléments d'interface
  // =====================================================================

  /** Bouton de la planche étiré en largeur : bouts arrondis conservés, milieu étiré. */
  private slice3(c: CanvasRenderingContext2D, name: string, cap: number, w: number, h: number) {
    const img = this.source(name);
    const sw = img.width;
    const sh = img.height;
    const dc = Math.min(w / 2, (cap * h) / sh);
    c.drawImage(img, 0, 0, cap, sh, 0, 0, dc, h);
    c.drawImage(img, cap, 0, sw - cap * 2, sh, dc, 0, w - dc * 2, h);
    c.drawImage(img, sw - cap, 0, cap, sh, w - dc, 0, dc, h);
  }

  private drawStart(c: CanvasRenderingContext2D, w: number, h: number, fu: number, label: string) {
    this.slice3(c, 'bouton-jaune', 26, w, h);
    const bh = h * 0.9;
    const size = Math.min(26 * fu, h * 0.42);
    c.font = font(size);
    const tw = c.measureText(label).width;
    const gap = 12 * fu;
    const x = (w - (size + gap + tw)) / 2;
    iconPlay(c, x + size / 2, bh / 2, size, '#14110a');
    c.fillStyle = '#14110a';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillText(label, x + size + gap, bh / 2 + fu);
  }

  private drawBlue(c: CanvasRenderingContext2D, w: number, h: number, u: number, fu: number, label: string, icon: 'gear' | 'exit') {
    this.slice3(c, 'bouton-bleu', 12, w, h);
    const bh = h * 0.92;
    c.font = font(Math.min(16 * fu, h * 0.36), 800);
    const tw = c.measureText(label).width;
    const is = Math.min(22 * fu, h * 0.48);
    const gap = 8 * u;
    const x = (w - (is + gap + tw)) / 2;
    if (icon === 'gear') c.drawImage(this.source('roue'), x, bh / 2 - is / 2, is, is);
    else iconExit(c, x + is / 2, bh / 2, is * 0.85, '#ffffff');
    c.fillStyle = '#ffffff';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillText(label, x + is + gap, bh / 2 + u * 0.5);
  }

  private drawCard(c: CanvasRenderingContext2D, w: number, h: number, u: number, fu: number) {
    const s = this.state;
    const bh = h - 3 * u;
    roundBox(c, 0, 0, w, bh, 14 * u, {
      fill: vGradient(c, 0, bh, [
        [0, '#1c6a4b'],
        [1, '#134a37'],
      ]),
      stroke: '#f6c544',
      line: 2 * u,
      shadow: { color: 'rgba(0,0,0,0.35)', dy: 3 * u },
    });
    const pad = 6 * u;
    const f = bh - pad * 2;
    const cx = pad + f / 2;
    const cy = bh / 2;
    c.save();
    c.beginPath();
    c.arc(cx, cy, f / 2, 0, Math.PI * 2);
    c.fillStyle = '#cfeefa';
    c.fill();
    c.clip();
    if (this.portrait) c.drawImage(this.portrait, cx - f / 2, cy - f / 2, f, f);
    c.restore();
    c.beginPath();
    c.arc(cx, cy, f / 2 - u, 0, Math.PI * 2);
    c.lineWidth = 2 * u;
    c.strokeStyle = '#ffffff';
    c.stroke();

    const x0 = pad + f + 10 * u;
    const maxW = w - x0 - 10 * u;
    const lines = 15 * fu + 15 * fu + 11 * fu + 12 * fu;
    let y = (bh - lines) / 2;
    c.fillStyle = '#ffffff';
    c.textBaseline = 'top';
    c.textAlign = 'left';
    c.font = font(13 * fu);
    fitText(c, s.name.toUpperCase(), x0, y, maxW);
    y += 15 * fu;
    c.font = font(13 * fu, 800);
    c.fillText(`Niv. ${s.level}`, x0, y);
    y += 17 * fu;
    roundBox(c, x0, y, maxW, 6 * fu, 3 * fu, { fill: 'rgba(0,0,0,0.35)' });
    const pct = clamp(s.xpPct, 0, 100) / 100;
    if (pct > 0) {
      const g = c.createLinearGradient(x0, 0, x0 + maxW, 0);
      g.addColorStop(0, '#7be35a');
      g.addColorStop(1, '#3fbf55');
      roundBox(c, x0, y, Math.max(6 * fu, maxW * pct), 6 * fu, 3 * fu, { fill: g });
    }
    y += 9 * fu;
    c.font = font(10 * fu);
    c.fillStyle = '#8be88f';
    c.fillText('EXP', x0, y);
    const ew = c.measureText('EXP ').width;
    c.fillStyle = '#ffffff';
    c.font = font(10 * fu, 700);
    fitText(c, s.xpText, x0 + ew, y, maxW - ew);
  }

  private drawChip(c: CanvasRenderingContext2D, w: number, h: number, u: number, fu: number, icon: 'piece' | 'diamant', text: string) {
    roundBox(c, 0, 0, w, h, h / 2, { fill: 'rgba(11,34,46,0.9)', stroke: 'rgba(255,255,255,0.3)', line: 2 * u });
    const is = h - 6 * u;
    const src = this.source(icon);
    const iw = Math.min((is * src.width) / src.height, is * 1.3);
    c.drawImage(src, 3 * u, 3 * u, iw, is);
    c.fillStyle = '#ffffff';
    c.font = font(13 * fu, 800);
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    const tx = 3 * u + iw + 6 * u;
    fitText(c, text, tx, h / 2 + u * 0.5, w - tx - 10 * u);
  }

  // =====================================================================
  // Animation
  // =====================================================================

  update(time: number) {
    const L = this.layout;
    if (!this.built || !L) return;
    const t = time / 1000;
    const still = this.state.still;

    // Ville : très léger zoom lent (en portrait, le bas reste collé au sol pavé)
    const zoom = still ? 1 : 1 + 0.025 * wave(t, 26);
    const k = L.city.k * zoom;
    const cw = CITY.w * L.city.k;
    const ch = CITY.h * L.city.k;
    const ccx = L.city.x + cw / 2;
    const ccy = L.mode === 'portrait' ? L.city.y + ch - (ch * zoom) / 2 : L.city.y + ch / 2;
    this.city.setPosition(ccx, ccy).setDisplaySize(cw * zoom, ch * zoom);
    const map = (px: number, py: number) => ({ x: ccx + (px - CITY.w / 2) * k, y: ccy + (py - CITY.h / 2) * k });

    // Remous et gouttes de la fontaine
    this.ripples.forEach((img, i) => {
      if (still) return img.setVisible(false);
      const p = map(FOUNTAIN.x, FOUNTAIN.y);
      const q = (t / 2.7 + i / 3) % 1;
      const sc = (0.4 + 1.1 * (1 - Math.pow(1 - q, 2))) * FOUNTAIN.k * k;
      img.setVisible(true).setPosition(p.x, p.y).setDisplaySize(60 * sc, 22 * sc).setAlpha(0.75 * (1 - q));
    });
    this.spray.forEach((img, i) => {
      if (still) return img.setVisible(false);
      const p = map(SPRAY.x + (i - 1.5) * 22, SPRAY.y + (i % 2) * 14);
      const tw = 1 - wave(t, 1.6 + i * 0.3, i * 0.5);
      const size = 14 * tw * Math.max(0.6, k * 1.4);
      img.setVisible(true).setPosition(p.x, p.y).setDisplaySize(size, size).setAlpha(tw).setRotation(t + i);
    });

    // Colombes qui traversent le ciel
    this.birds.forEach((img, i) => {
      if (still) return img.setVisible(false);
      const dur = 16 + i * 5;
      const q = ((t + i * 7) / dur) % 1;
      const dir = i % 2 === 0 ? 1 : -1;
      const span = this.W + 200;
      const x = dir > 0 ? -100 + span * q : this.W + 100 - span * q;
      const y = Math.max(20, map(0, BIRDS_Y[i] ?? 80).y) + Math.sin(t * 1.4 + i) * 6;
      const frame = BIRD_FRAMES[Math.floor((t / 0.6) * 6 + i) % 6];
      if (frame && img.texture.key !== frame && this.textures.exists(frame)) img.setTexture(frame);
      const bw = (i === 2 ? 44 : 58) * L.u;
      img.setVisible(true).setPosition(x, y).setDisplaySize(bw, bw / 2).setFlipX(dir < 0);
    });

    // Arbres, haies et bannière dans le vent (pied fixe)
    for (const img of this.props) {
      const p = img.getData('prop') as Prop;
      img.setAngle(p.sway && !still ? Math.sin(t * 1.3 + p.x * 0.05) * p.sway : 0);
    }

    const intro = (name: ButtonName | 'logo' | 'hero') => {
      if (still) return { dx: 0, dy: 0, a: 1 };
      const conf = INTRO[name];
      const q = clamp((t - this.introAt - conf.delay) / INTRO_DUR, 0, 1);
      const e = easeOutBack(q);
      return { dx: conf.dx * (1 - e) * L.u, dy: conf.dy * (1 - e) * L.u, a: Math.min(1, q * 2.5) };
    };

    // Héros vu de dos qui regarde la ville (respiration)
    {
      const i = intro('hero');
      const hh = L.hero.h;
      const hw = (hh * this.hero.frame.width) / this.hero.frame.height;
      const b = still ? 0 : wave(t, 2.4) * 0.015;
      this.hero.setPosition(L.hero.x + i.dx, L.hero.y).setDisplaySize(hw * (1 + b), hh * (1 - b)).setAlpha(i.a);
      this.heroShadow.setPosition(L.hero.x + i.dx, L.hero.y - 2).setDisplaySize(hw * 0.9, hh * 0.09).setAlpha(0.3 * i.a);
    }

    // Logo qui flotte, rayons qui tournent, étincelles
    {
      const f = still ? 0 : wave(t, 3.2) * 6 * L.u;
      const i = intro('logo');
      const lx = L.logo.x + L.logo.w / 2;
      const ly = L.logo.y + L.logo.h / 2 + i.dy - f;
      this.logo.setPosition(lx, ly).setDisplaySize(L.logo.w, L.logo.h).setAlpha(i.a);
      const rs = L.logo.w * 1.45;
      this.rays
        .setVisible(!still)
        .setPosition(lx, L.logo.y + L.logo.h * 0.42 + i.dy - f)
        .setDisplaySize(rs, rs)
        .setRotation(t * 0.12)
        .setAlpha(0.3 * i.a * (0.75 + 0.25 * wave(t, 4)));
    }
    this.sparks.forEach((img, n) => {
      const sp = SPARKS[n];
      if (still) return img.setVisible(false);
      const tw = 1 - wave(t, 2.2 + (n % 3) * 0.5, -sp.d);
      const size = 16 * sp.s * (0.4 + 0.6 * tw) * L.u;
      img
        .setVisible(true)
        .setPosition(L.logo.x + L.logo.w * sp.x, L.logo.y + L.logo.h * sp.y)
        .setDisplaySize(size, size)
        .setRotation(t * 0.8 + n)
        .setAlpha(tw);
    });

    // Boutons : entrée, appui, « Commencer » qui pulse avec un halo, roue qui oscille
    for (const [name, img] of this.buttons) {
      const r = L.rects[name];
      if (r.w <= 0) continue;
      const i = intro(name);
      const down = this.pressed === name ? 3 * L.u : 0;
      let scale = 1;
      if (name === 'start' && !still) scale = 1 + 0.03 * wave(t, 2);
      if (name === 'gear') img.setRotation(still ? 0 : Math.sin(t * 0.5) * 0.15);
      if (this.pressed === name) scale *= 0.96;
      img
        .setPosition(r.x + r.w / 2 + i.dx, r.y + r.h / 2 + i.dy + down)
        .setDisplaySize(r.w * scale, r.h * scale)
        .setAlpha(i.a);
    }
    const sr = L.rects.start;
    const gi = intro('start');
    this.glow
      .setVisible(!still)
      .setPosition(sr.x + sr.w / 2, sr.y + sr.h / 2 + gi.dy)
      .setDisplaySize(sr.w * 1.35, sr.h * 2.4)
      .setAlpha(gi.a * (0.22 + 0.28 * wave(t, 2)));
  }
}
