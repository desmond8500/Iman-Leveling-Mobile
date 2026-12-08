import Phaser from 'phaser';
import { ambArt } from '@/game/city/ambience';
import { wave } from '@/game/core/canvasKit';
import { pixelRatio, type FittingScene } from '@/game/core/createGame';
import type { HomeAction, HomeCallbacks, HomeViewState } from './types';

/**
 * Écran d'accueil du parcours, dessiné avec Phaser : l'illustration de la ville (le héros regarde
 * la mosquée depuis la colline), le logo et trois boutons de la planche d'interface, chacun avec
 * ses états normal, survol et pressé.
 * - Paysage : l'illustration entière en fond, logo en haut au centre, menu en dessous.
 * - Portrait : l'illustration cadrée sur la mosquée, logo en haut, menu en bas.
 * Animations : entrée des éléments, logo qui flotte avec rayons et étincelles, colombes,
 * remous de la fontaine, léger zoom du décor, halo du bouton « Commencer » puis fondu de sortie.
 * Coordonnées de la scène en pixels CSS (la caméra applique la densité de l'écran).
 */

const ART = import.meta.glob('../../assets/home/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const art = (name: string) => ART[`../../assets/home/${name}.webp`] ?? '';
const key = (name: string) => `home:${name}`;

/** Taille de l'illustration et du logo (pixels). */
const BG = { w: 1670, h: 941 };
const LOGO = { w: 800, h: 545 };
/** Point gardé au centre en portrait (la mosquée). */
const MOSQUE_X = 1380;
/** Bassin et jet de la fontaine dans l'illustration. */
const FOUNTAIN = { x: 1240, y: 688, k: 2.4 };
const SPRAY = { x: 1240, y: 640 };
/** Altitudes des colombes (pixels de l'illustration). */
const BIRDS_Y = [90, 150, 55];

type ButtonName = 'start' | 'settings' | 'quit';
type ButtonState = 'normal' | 'survol' | 'presse';
const BUTTONS: Record<ButtonName, { file: string; action: HomeAction }> = {
  start: { file: 'commencer', action: 'start' },
  settings: { file: 'parametres', action: 'settings' },
  quit: { file: 'quitter', action: 'quit' },
};
const STATES: ButtonState[] = ['normal', 'survol', 'presse'];
const IMAGES = ['fond', 'logo', ...Object.values(BUTTONS).flatMap((b) => STATES.map((s) => `bouton-${b.file}-${s}`))];

type Rect = { x: number; y: number; w: number; h: number };
type Img = Phaser.GameObjects.Image;

interface Layout {
  portrait: boolean;
  u: number;
  /** Illustration : coin haut-gauche et échelle. */
  bg: { x: number; y: number; k: number };
  logo: Rect;
  /** Largeur de chaque bouton (la hauteur suit l'image), centre du bouton. */
  buttons: Record<ButtonName, { cx: number; cy: number; w: number }>;
  /** Voile sombre derrière le menu. */
  veil: Rect;
}

const INTRO: Record<ButtonName | 'logo', { dy: number; delay: number }> = {
  logo: { dy: -40, delay: 0 },
  start: { dy: 60, delay: 0.2 },
  settings: { dy: 60, delay: 0.3 },
  quit: { dy: 60, delay: 0.38 },
};
const INTRO_DUR = 0.55;
const BIRD_FRAMES = Array.from({ length: 6 }, (_, i) => ambArt(`colombe-${i}`));
const RIPPLE_FRAMES = [0, 1, 2].map((i) => ambArt(`remous-${i}`));
const SPARKS = [
  { x: 0.08, y: 0.4, s: 1, d: 0 },
  { x: 0.93, y: 0.35, s: 1.2, d: 0.7 },
  { x: 0.2, y: 0.85, s: 0.8, d: 1.3 },
  { x: 0.82, y: 0.82, s: 0.9, d: 0.4 },
  { x: 0.58, y: 0.03, s: 1.1, d: 1.8 },
  { x: 0.3, y: 0.15, s: 0.7, d: 1.1 },
  { x: 0.72, y: 0.18, s: 0.7, d: 2.2 },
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
  private layout: Layout | null = null;

  private bg!: Img;
  private veil!: Img;
  private veilKey = '';
  private rays!: Img;
  private glow!: Img;
  private logo!: Img;
  private sparks: Img[] = [];
  private spray: Img[] = [];
  private birds: Img[] = [];
  private ripples: Img[] = [];
  private buttons = new Map<ButtonName, Img>();

  private introAt = 0;
  private pressed: ButtonName | '' = '';
  private hovered: ButtonName | '' = '';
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
    if (this.built) this.relayout();
  }

  fit(width: number, height: number, ratio: number) {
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
    this.hovered = '';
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
      if (!this.alive) return;
      this.build();
      this.built = true;
      this.relayout();
      this.enter();
      this.cb.ready();
    });
    this.load.start();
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
  }

  private build() {
    this.bg = this.add.image(0, 0, key('fond')).setDepth(0);
    for (const u of RIPPLE_FRAMES) {
      this.ripples.push(this.add.image(0, 0, this.textures.exists(u) ? u : '__DEFAULT').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(1));
    }
    for (let i = 0; i < 4; i++) this.spray.push(this.add.image(0, 0, 'home:star').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(1));
    for (let i = 0; i < 3; i++) this.birds.push(this.add.image(0, 0, BIRD_FRAMES[0]).setDepth(2));
    this.veil = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0).setDepth(3);
    this.rays = this.add.image(0, 0, 'home:rays').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(4);
    this.logo = this.add.image(0, 0, key('logo')).setDepth(5);
    for (let i = 0; i < SPARKS.length; i++) this.sparks.push(this.add.image(0, 0, 'home:star').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(6));
    this.glow = this.add.image(0, 0, 'home:glow').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(7);

    for (const name of Object.keys(BUTTONS) as ButtonName[]) {
      const img = this.add.image(0, 0, this.buttonKey(name, 'normal')).setDepth(8);
      img.setInteractive({ useHandCursor: true, pixelPerfect: false });
      img.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => (this.hovered = name));
      img.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => (this.pressed = name));
      img.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {
        if (this.hovered === name) this.hovered = '';
        if (this.pressed === name) this.pressed = '';
      });
      img.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
        if (this.pressed === name) this.act(name);
        this.pressed = '';
      });
      this.buttons.set(name, img);
    }
    this.input.on(Phaser.Input.Events.POINTER_UP, (_p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      // Relâché ailleurs que sur un bouton : rien n'est appuyé
      if (!over.length) this.pressed = '';
    });
  }

  private buttonKey(name: ButtonName, state: ButtonState) {
    return key(`bouton-${BUTTONS[name].file}-${state}`);
  }

  private act(name: ButtonName) {
    if (this.leaving) return;
    const action = BUTTONS[name].action;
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
    // L'illustration couvre tout l'écran
    const k = Math.max(W / BG.w, H / BG.h);
    const portrait = W < H * 1.05;
    const bgX = portrait ? clamp(W / 2 - MOSQUE_X * k, W - BG.w * k, 0) : (W - BG.w * k) / 2;
    const bgY = (H - BG.h * k) * 0.5;
    const ratioStart = this.ratio('start');
    const ratioBlue = this.ratio('settings');

    if (!portrait) {
      // Paysage : logo en haut au centre, menu en dessous
      const u = clamp(H / 700, 0.7, 1.6);
      const cx = W / 2;
      const lh = Math.min(H * 0.4, (W * 0.42 * LOGO.h) / LOGO.w);
      const lw = (lh * LOGO.w) / LOGO.h;
      const logo: Rect = { x: cx - lw / 2, y: top + H * 0.05, w: lw, h: lh };
      const sw = Math.min(W * 0.3, 400 * u);
      const sh = sw / ratioStart;
      const gap = 12 * u;
      const bw = (sw - gap) / 2;
      const bh = bw / ratioBlue;
      const menuH = sh + gap + bh;
      const startY = clamp(H * 0.58, logo.y + lh + 16 * u, H - bottom - 24 * u - menuH);
      return {
        portrait,
        u,
        bg: { x: bgX, y: bgY, k },
        logo,
        buttons: {
          start: { cx, cy: startY + sh / 2, w: sw },
          settings: { cx: cx - (bw + gap) / 2, cy: startY + sh + gap + bh / 2, w: bw },
          quit: { cx: cx + (bw + gap) / 2, cy: startY + sh + gap + bh / 2, w: bw },
        },
        veil: { x: 0, y: startY - 60 * u, w: W, h: H - startY + 60 * u },
      };
    }

    // Portrait : logo en haut, menu en bas
    const u = clamp(W / 390, 0.85, 1.4);
    const cx = W / 2;
    const lw = Math.min(W * 0.9, 380 * u);
    const lh = (lw * LOGO.h) / LOGO.w;
    const logo: Rect = { x: cx - lw / 2, y: top + 24 * u, w: lw, h: lh };
    const sw = Math.min(W * 0.84, 330 * u);
    const sh = sw / ratioStart;
    const gap = 12 * u;
    const bw = (sw - gap) / 2;
    const bh = bw / ratioBlue;
    const rowY = H - bottom - 24 * u - bh;
    const startY = rowY - gap - sh;
    return {
      portrait,
      u,
      bg: { x: bgX, y: bgY, k },
      logo,
      buttons: {
        start: { cx, cy: startY + sh / 2, w: sw },
        settings: { cx: cx - (bw + gap) / 2, cy: rowY + bh / 2, w: bw },
        quit: { cx: cx + (bw + gap) / 2, cy: rowY + bh / 2, w: bw },
      },
      veil: { x: 0, y: startY - 80 * u, w: W, h: H - startY + 80 * u },
    };
  }

  /** Largeur / hauteur de l'image normale d'un bouton. */
  private ratio(name: ButtonName) {
    const f = this.textures.get(this.buttonKey(name, 'normal')).get();
    return f.width / f.height || 3;
  }

  private relayout() {
    if (!this.built) return;
    const L = this.computeLayout();
    this.layout = L;
    this.paintVeil(L);
    this.update(this.time.now);
  }

  /** Dégradé sombre derrière le menu, pour la lisibilité. */
  private paintVeil(L: Layout) {
    const v = L.veil;
    const R = this.cameras.main.zoom;
    const k = `home:veil:${Math.round(v.w * R)}x${Math.round(v.h * R)}`;
    if (!this.textures.exists(k)) {
      const tex = this.textures.createCanvas(k, Math.max(1, Math.round(v.w * R)), Math.max(1, Math.round(v.h * R)));
      if (!tex) return;
      const c = tex.context;
      const g = c.createLinearGradient(0, 0, 0, tex.height);
      g.addColorStop(0, 'rgba(8,30,22,0)');
      g.addColorStop(1, 'rgba(8,30,22,0.6)');
      c.fillStyle = g;
      c.fillRect(0, 0, tex.width, tex.height);
      tex.refresh();
    }
    this.veil.setTexture(k).setPosition(v.x, v.y).setDisplaySize(v.w, v.h);
    if (this.veilKey && this.veilKey !== k && this.textures.exists(this.veilKey)) this.textures.remove(this.veilKey);
    this.veilKey = k;
  }

  // =====================================================================
  // Animation
  // =====================================================================

  update(time: number) {
    const L = this.layout;
    if (!this.built || !L) return;
    const t = time / 1000;
    const still = this.state.still;

    // Décor : très léger zoom lent autour de son centre
    const zoom = still ? 1 : 1 + 0.025 * wave(t, 26);
    const k = L.bg.k * zoom;
    const cx = L.bg.x + (BG.w * L.bg.k) / 2;
    const cy = L.bg.y + (BG.h * L.bg.k) / 2;
    this.bg.setPosition(cx, cy).setDisplaySize(BG.w * k, BG.h * k);
    const map = (px: number, py: number) => ({ x: cx + (px - BG.w / 2) * k, y: cy + (py - BG.h / 2) * k });

    // Remous et gouttes de la fontaine
    this.ripples.forEach((img, i) => {
      if (still) return img.setVisible(false);
      const p = map(FOUNTAIN.x, FOUNTAIN.y);
      const q = (t / 2.7 + i / 3) % 1;
      const sc = (0.4 + 1.1 * (1 - Math.pow(1 - q, 2))) * FOUNTAIN.k * k;
      img.setVisible(true).setPosition(p.x, p.y).setDisplaySize(60 * sc, 22 * sc).setAlpha(0.7 * (1 - q));
    });
    this.spray.forEach((img, i) => {
      if (still) return img.setVisible(false);
      const p = map(SPRAY.x + (i - 1.5) * 24, SPRAY.y + (i % 2) * 16);
      const tw = 1 - wave(t, 1.6 + i * 0.3, i * 0.5);
      const size = 16 * tw * Math.max(0.6, k * 1.4);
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

    const intro = (name: ButtonName | 'logo') => {
      if (still) return { dy: 0, a: 1 };
      const conf = INTRO[name];
      const q = clamp((t - this.introAt - conf.delay) / INTRO_DUR, 0, 1);
      return { dy: conf.dy * (1 - easeOutBack(q)) * L.u, a: Math.min(1, q * 2.5) };
    };

    // Logo qui flotte, rayons qui tournent, étincelles
    {
      const f = still ? 0 : wave(t, 3.2) * 6 * L.u;
      const i = intro('logo');
      const lx = L.logo.x + L.logo.w / 2;
      const ly = L.logo.y + L.logo.h / 2 + i.dy - f;
      this.logo.setPosition(lx, ly).setDisplaySize(L.logo.w, L.logo.h).setAlpha(i.a);
      const rs = L.logo.w * 1.3;
      this.rays
        .setVisible(!still)
        .setPosition(lx, L.logo.y + L.logo.h * 0.35 + i.dy - f)
        .setDisplaySize(rs, rs)
        .setRotation(t * 0.12)
        .setAlpha(0.3 * i.a * (0.75 + 0.25 * wave(t, 4)));
      this.sparks.forEach((img, n) => {
        const sp = SPARKS[n];
        if (still) return img.setVisible(false);
        const tw = 1 - wave(t, 2.2 + (n % 3) * 0.5, -sp.d);
        const size = 16 * sp.s * (0.4 + 0.6 * tw) * L.u;
        img
          .setVisible(true)
          .setPosition(L.logo.x + L.logo.w * sp.x, L.logo.y + L.logo.h * sp.y + i.dy - f)
          .setDisplaySize(size, size)
          .setRotation(t * 0.8 + n)
          .setAlpha(tw * i.a);
      });
    }

    // Boutons : image de l'état (normal, survol, pressé), entrée, « Commencer » qui pulse
    for (const [name, img] of this.buttons) {
      const b = L.buttons[name];
      const i = intro(name);
      const state: ButtonState = this.pressed === name ? 'presse' : this.hovered === name ? 'survol' : 'normal';
      const tex = this.buttonKey(name, state);
      if (img.texture.key !== tex) img.setTexture(tex);
      // Même échelle pour les trois images : celles qui ont un halo débordent un peu
      const normal = this.textures.get(this.buttonKey(name, 'normal')).get();
      let scale = b.w / normal.width;
      if (name === 'start' && !still && state === 'normal') scale *= 1 + 0.025 * wave(t, 2);
      img
        .setPosition(b.cx, b.cy + i.dy + (state === 'presse' ? 2 * L.u : 0))
        .setDisplaySize(img.frame.width * scale, img.frame.height * scale)
        .setAlpha(i.a);
    }
    const sb = L.buttons.start;
    const gi = intro('start');
    const sh = sb.w / this.ratio('start');
    this.glow
      .setVisible(!still)
      .setPosition(sb.cx, sb.cy + gi.dy)
      .setDisplaySize(sb.w * 1.3, sh * 2.4)
      .setAlpha(gi.a * (0.18 + 0.25 * wave(t, 2)));
  }
}
