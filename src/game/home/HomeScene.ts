import Phaser from 'phaser';
import { spriteSet } from '@/data/characters';
import { ambArt } from '@/game/city/ambience';
import {
  font,
  fitText,
  iconCoin,
  iconExit,
  iconGear,
  iconGem,
  iconPlay,
  loadHtmlImage,
  roundBox,
  vGradient,
  wave,
} from '@/game/core/canvasKit';
import { pixelRatio, type FittingScene } from '@/game/core/createGame';
import logoUrl from '@/assets/parcours-logo.webp';
import webBgUrl from '@/assets/parcours-home-web.webp';
import mobileBgUrl from '@/assets/parcours-home-mobile.webp';
import type { HomeAction, HomeCallbacks, HomeViewState } from './types';

/**
 * Écran d'accueil du parcours, dessiné avec Phaser.
 * - Paysage large (web) : l'illustration entière (1229 × 693) ; carte du joueur, compteurs et
 *   boutons posés exactement sur ceux dessinés dans l'image.
 * - Portrait (mobile) : la mosquée en plein écran, logo, carte du joueur et menu en bas.
 * Animations : entrée des éléments, logo qui flotte avec des rayons et des étincelles, bouton
 * « Commencer » qui pulse, colombes dans le ciel, remous de la fontaine, léger zoom du décor.
 * Les coordonnées de la scène sont en pixels CSS (la caméra applique la densité de l'écran).
 */

const WEB = { w: 1229, h: 693 };
const MOBILE = { w: 744, h: 1254 };
const LOGO = { w: 720, h: 489 };

type Mode = 'web' | 'mobile';
type Rect = { x: number; y: number; w: number; h: number };
type ButtonName = 'card' | 'hasanat' | 'places' | 'gear' | 'start' | 'settings' | 'quit';
type Img = Phaser.GameObjects.Image;

interface Layout {
  mode: Mode;
  /** Unité des traits et arrondis ; unité des textes. */
  u: number;
  fu: number;
  /** Décor : image, taille affichée et position (coin haut-gauche). */
  bg: { key: string; iw: number; ih: number } & Rect;
  rects: Record<ButtonName, Rect>;
  logo: Rect | null;
  /** Zone des étincelles (le logo, dessiné ou dans l'image). */
  sparkle: Rect;
  /** Fontaine du décor (coordonnées de l'image) et taille de ses remous. */
  fountain: { x: number; y: number; k: number };
  /** Altitudes des colombes (coordonnées de l'image). */
  birds: number[];
}

/** Ce que chaque bouton déclenche. */
const ACTION: Record<ButtonName, HomeAction> = {
  card: 'character',
  hasanat: 'character',
  places: 'start',
  gear: 'settings',
  start: 'start',
  settings: 'settings',
  quit: 'quit',
};
/** Ordre et décalage d'entrée de chaque élément. */
const INTRO: Record<ButtonName | 'logo', { dx: number; dy: number; delay: number }> = {
  card: { dx: -50, dy: 0, delay: 0.05 },
  hasanat: { dx: 50, dy: 0, delay: 0.1 },
  places: { dx: 50, dy: 0, delay: 0.15 },
  gear: { dx: 50, dy: 0, delay: 0.2 },
  logo: { dx: 0, dy: -40, delay: 0 },
  start: { dx: 0, dy: 60, delay: 0.25 },
  settings: { dx: 0, dy: 60, delay: 0.33 },
  quit: { dx: 0, dy: 60, delay: 0.4 },
};
const INTRO_DUR = 0.55;
const BIRD_FRAMES = Array.from({ length: 6 }, (_, i) => ambArt(`colombe-${i}`));
const RIPPLE_FRAMES = [0, 1, 2].map((i) => ambArt(`remous-${i}`));
/** Étincelles autour du logo : position relative (0..1) et décalage. */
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

export class HomeScene extends Phaser.Scene implements FittingScene {
  private state: HomeViewState;
  private readonly cb: HomeCallbacks;
  private alive = true;
  private built = false;

  private W = 1;
  private H = 1;
  private R = 1;
  private layout: Layout | null = null;

  private backdrop!: Img;
  private bg!: Img;
  private veil!: Img;
  private rays!: Img;
  private glow!: Img;
  private logo!: Img;
  private sparks: Img[] = [];
  private birds: Img[] = [];
  private ripples: Img[] = [];
  private buttons = new Map<ButtonName, Img>();
  /** Clé de texture actuelle de chaque élément dessiné (pour libérer l'ancienne). */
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
    void this.loadPortrait().then(() => this.relayout());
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
  // Construction
  // =====================================================================

  create() {
    this.events.once(Phaser.Scenes.Events.DESTROY, () => (this.alive = false));
    this.fit(this.scale.width, this.scale.height, pixelRatio());
    this.makeStaticTextures();
    for (const [k, u] of [
      ['home:bg-web', webBgUrl],
      ['home:bg-mobile', mobileBgUrl],
      ['home:logo', logoUrl],
    ] as const)
      this.load.image(k, u);
    for (const u of [...BIRD_FRAMES, ...RIPPLE_FRAMES]) if (u) this.load.image(u, u);
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      void this.loadPortrait().then(() => {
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

  private async loadPortrait() {
    const url = spriteSet(this.state.avatarId).portrait;
    if (url === this.portraitUrl) return;
    this.portraitUrl = url;
    const img = await loadHtmlImage(url);
    if (this.portraitUrl === url) this.portrait = img;
  }

  private makeStaticTextures() {
    const canvas = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
      if (this.textures.exists(key)) return;
      const tex = this.textures.createCanvas(key, w, h);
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
    this.backdrop = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0).setDepth(0);
    this.bg = this.add.image(0, 0, 'home:bg-mobile').setDepth(1);
    for (const u of RIPPLE_FRAMES) {
      this.ripples.push(this.add.image(0, 0, this.textures.exists(u) ? u : '__DEFAULT').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(2));
    }
    for (let i = 0; i < 3; i++) this.birds.push(this.add.image(0, 0, BIRD_FRAMES[0]).setOrigin(0.5).setDepth(3));
    this.veil = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0).setDepth(4);
    this.rays = this.add.image(0, 0, 'home:rays').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(5);
    this.logo = this.add.image(0, 0, 'home:logo').setDepth(6);
    for (let i = 0; i < SPARKS.length; i++) this.sparks.push(this.add.image(0, 0, 'home:star').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(7));
    this.glow = this.add.image(0, 0, 'home:glow').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(8);

    const names: ButtonName[] = ['card', 'hasanat', 'places', 'gear', 'start', 'settings', 'quit'];
    for (const name of names) {
      const img = this.add.image(0, 0, '__DEFAULT').setDepth(name === 'start' ? 10 : 9);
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
  // Mise en page (portrait ou paysage)
  // =====================================================================

  private computeLayout(): Layout {
    const W = this.W;
    const H = this.H;
    if (W >= 768 && W > H) {
      // Paysage : l'image entière, éléments posés sur ceux de l'illustration
      const s = Math.min(W / WEB.w, H / WEB.h);
      const ox = (W - WEB.w * s) / 2;
      const oy = (H - WEB.h * s) / 2;
      const r = (x: number, y: number, w: number, h: number): Rect => ({ x: ox + x * s, y: oy + y * s, w: w * s, h: h * s });
      return {
        mode: 'web',
        u: 1.23 * s,
        fu: 1.46 * s,
        bg: { key: 'home:bg-web', iw: WEB.w, ih: WEB.h, x: ox, y: oy, w: WEB.w * s, h: WEB.h * s },
        rects: {
          card: r(20.9, 13.9, 322, 108),
          hasanat: r(855, 14.6, 173, 50),
          places: r(1032.9, 14.6, 133, 50),
          gear: r(1170.8, 14.6, 52.8, 50),
          start: r(427.4, 443.5, 373.2, 83),
          settings: r(420, 544.8, 185.4, 53.7),
          quit: r(622.6, 544.8, 185.4, 53.7),
        },
        logo: null,
        sparkle: r(380, 60, 470, 340),
        fountain: { x: 910, y: 512, k: 1.3 },
        birds: [70, 115, 150],
      };
    }

    // Portrait : décor en couverture, centré sur la mosquée
    const { top, bottom } = this.state.insets;
    const k = Math.max(W / MOBILE.w, H / MOBILE.h);
    const bw = MOBILE.w * k;
    const bh = MOBILE.h * k;
    const t = top + 12;
    const side = 14;
    const chipW = 100;
    const chipH = 32;
    const card: Rect = { x: side, y: t, w: Math.min(230, W - side * 2 - chipW - 10), h: 64 };
    const hasanat: Rect = { x: W - side - chipW, y: t, w: chipW, h: chipH };
    const places: Rect = { x: W - side - chipW, y: t + chipH + 6, w: chipW, h: chipH };
    const gear: Rect = { x: W - side - 36, y: t + (chipH + 6) * 2, w: 36, h: 36 };
    const mw = Math.min(W - side * 2, 380);
    const mx = (W - mw) / 2;
    const rowH = 52;
    const rowY = H - bottom - 20 - rowH;
    const startH = 67;
    const startY = rowY - 12 - startH;
    const headerBottom = Math.max(card.y + card.h, gear.y + gear.h);
    let lw = Math.min(W * 0.88, 360);
    let lh = (lw * LOGO.h) / LOGO.w;
    const room = startY - 16 - (headerBottom + 8);
    if (lh > room) {
      lh = Math.max(60, room);
      lw = (lh * LOGO.w) / LOGO.h;
    }
    const logo: Rect = { x: (W - lw) / 2, y: headerBottom + 8, w: lw, h: lh };
    return {
      mode: 'mobile',
      u: 1,
      fu: 1,
      bg: { key: 'home:bg-mobile', iw: MOBILE.w, ih: MOBILE.h, x: (W - bw) / 2, y: (H - bh) * 0.4, w: bw, h: bh },
      rects: {
        card,
        hasanat,
        places,
        gear,
        start: { x: mx, y: startY, w: mw, h: startH },
        settings: { x: mx, y: rowY, w: (mw - 12) / 2, h: rowH },
        quit: { x: mx + (mw + 12) / 2, y: rowY, w: (mw - 12) / 2, h: rowH },
      },
      logo,
      sparkle: logo,
      fountain: { x: 112, y: 895, k: 2.2 },
      birds: [95, 150, 60],
    };
  }

  /** Recalcule la mise en page et redessine ce qui a changé. */
  private relayout() {
    if (!this.built) return;
    const L = this.computeLayout();
    this.layout = L;
    const s = this.state;
    const { W, H } = this;

    this.bg.setTexture(L.bg.key);

    // Fond autour de l'illustration (paysage) ou voile sombre en bas (portrait)
    if (L.mode === 'web') {
      this.paint('backdrop', this.backdrop, W, H, `${Math.round(W)}x${Math.round(H)}:${Math.round(L.bg.x)}`, (c) => {
        const g = c.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H * 0.4, Math.max(W, H) * 0.7);
        g.addColorStop(0, '#1d5a44');
        g.addColorStop(1, '#0b2a22');
        c.fillStyle = g;
        c.fillRect(0, 0, W, H);
        c.shadowColor = 'rgba(0,0,0,0.45)';
        c.shadowBlur = 30;
        c.shadowOffsetY = 10;
        c.fillStyle = '#0b2a22';
        c.fillRect(L.bg.x + 4, L.bg.y + 4, L.bg.w - 8, L.bg.h - 8);
      });
      this.backdrop.setVisible(true).setPosition(0, 0);
      this.veil.setVisible(false);
    } else {
      this.backdrop.setVisible(false);
      const vh = H * 0.42;
      this.paint('veil', this.veil, W, vh, `${Math.round(W)}x${Math.round(vh)}`, (c) => {
        c.fillStyle = vGradient(c, 0, vh, [
          [0, 'rgba(8,30,22,0)'],
          [1, 'rgba(8,30,22,0.7)'],
        ]);
        c.fillRect(0, 0, W, vh);
      });
      this.veil.setVisible(true).setPosition(0, H - vh);
    }

    // Éléments d'interface dessinés
    const { u, fu } = L;
    const R = L.rects;
    this.paint('card', this.buttons.get('card')!, R.card.w, R.card.h, `${s.name}|${s.level}|${s.xpText}|${s.xpPct}|${this.portraitUrl}|${!!this.portrait}`, (c) =>
      this.drawCard(c, R.card.w, R.card.h, u, fu),
    );
    const chipFill = L.mode === 'web' ? '#0d2a36' : 'rgba(11,34,46,0.88)';
    this.paint('hasanat', this.buttons.get('hasanat')!, R.hasanat.w, R.hasanat.h, s.hasanat, (c) =>
      this.drawChip(c, R.hasanat.w, R.hasanat.h, u, fu, chipFill, 'coin', s.hasanat),
    );
    this.paint('places', this.buttons.get('places')!, R.places.w, R.places.h, s.places, (c) =>
      this.drawChip(c, R.places.w, R.places.h, u, fu, chipFill, 'gem', s.places),
    );
    this.paint('gear', this.buttons.get('gear')!, R.gear.w, R.gear.h, chipFill, (c) => {
      const w = R.gear.w;
      const h = R.gear.h;
      roundBox(c, 0, 0, w, h, Math.min(w, h) / 2, { fill: chipFill, stroke: 'rgba(255,255,255,0.25)', line: 1.8 * u });
      iconGear(c, w / 2, h / 2, Math.min(w, h) * 0.62, '#ffffff', chipFill);
    });
    this.paint('start', this.buttons.get('start')!, R.start.w, R.start.h, s.startLabel, (c) => this.drawPrimary(c, R.start.w, R.start.h, u, fu, s.startLabel));
    this.paint('settings', this.buttons.get('settings')!, R.settings.w, R.settings.h, 'Paramètres', (c) =>
      this.drawButton(c, R.settings.w, R.settings.h, u, fu, 'Paramètres', 'gear'),
    );
    this.paint('quit', this.buttons.get('quit')!, R.quit.w, R.quit.h, 'Quitter', (c) => this.drawButton(c, R.quit.w, R.quit.h, u, fu, 'Quitter', 'exit'));

    // Zones à toucher à la nouvelle taille
    for (const [name, img] of this.buttons) {
      img.removeInteractive();
      if (name !== 'hasanat' && name !== 'places') img.setInteractive({ useHandCursor: true });
    }

    // Logo (portrait seulement : il est déjà dans l'illustration en paysage)
    this.logo.setVisible(!!L.logo);
    this.rays.setVisible(!!L.logo && !s.still);
    this.update(this.time.now);
  }

  /**
   * Dessine une texture de `w × h` pixels CSS à la densité de l'écran et la pose sur `img`.
   * `sig` résume le contenu : la texture n'est redessinée que s'il change.
   */
  private paint(name: string, img: Img, w: number, h: number, sig: string, draw: (c: CanvasRenderingContext2D) => void) {
    const R = this.R;
    const key = `home:${name}:${Math.round(w * R)}x${Math.round(h * R)}:${sig}`;
    if (!this.textures.exists(key)) {
      const tex = this.textures.createCanvas(key, Math.max(1, Math.round(w * R)), Math.max(1, Math.round(h * R)));
      if (!tex) return;
      const c = tex.context;
      c.save();
      c.scale(R, R);
      draw(c);
      c.restore();
      tex.refresh();
    }
    img.setTexture(key).setDisplaySize(w, h);
    const prev = this.texOf.get(name);
    this.texOf.set(name, key);
    if (prev && prev !== key && this.textures.exists(prev)) this.textures.remove(prev);
  }

  // =====================================================================
  // Dessin des éléments d'interface
  // =====================================================================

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
    // Portrait dans un médaillon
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

    // Nom, niveau, jauge et expérience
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
    const pct = Math.max(0, Math.min(100, s.xpPct)) / 100;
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

  private drawChip(c: CanvasRenderingContext2D, w: number, h: number, u: number, fu: number, fill: string, icon: 'coin' | 'gem', text: string) {
    roundBox(c, 0, 0, w, h, h / 2, { fill, stroke: 'rgba(255,255,255,0.25)', line: 2 * u });
    const is = h - 9 * u;
    const ix = 4 * u + is / 2;
    if (icon === 'coin') iconCoin(c, ix, h / 2, is);
    else iconGem(c, ix, h / 2, is * 0.95);
    c.fillStyle = '#ffffff';
    c.font = font(13 * fu, 800);
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    fitText(c, text, ix + is / 2 + 6 * u, h / 2 + u * 0.5, w - (ix + is / 2 + 6 * u) - 8 * u);
  }

  private drawPrimary(c: CanvasRenderingContext2D, w: number, h: number, u: number, fu: number, label: string) {
    const drop = 5 * u;
    const bh = h - drop;
    roundBox(c, 0, drop, w, bh, bh / 2, { fill: '#8a5200' });
    roundBox(c, 0, 0, w, bh, bh / 2, {
      fill: vGradient(c, 0, bh, [
        [0, '#ffe46b'],
        [0.45, '#ffe46b'],
        [0.55, '#ffbf1f'],
        [1, '#f5a10f'],
      ]),
      stroke: '#8a5200',
      line: 3 * u,
    });
    // Reflet
    roundBox(c, bh * 0.25, 4 * u, w - bh * 0.5, bh * 0.28, bh * 0.14, { fill: 'rgba(255,255,255,0.35)' });
    c.font = font(24 * fu);
    const tw = c.measureText(label).width;
    const is = 24 * fu;
    const gap = 10 * u;
    const x = (w - (is + gap + tw)) / 2;
    iconPlay(c, x + is / 2, bh / 2, is, '#1b1405');
    c.fillStyle = '#1b1405';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillText(label, x + is + gap, bh / 2 + u);
  }

  private drawButton(c: CanvasRenderingContext2D, w: number, h: number, u: number, fu: number, label: string, icon: 'gear' | 'exit') {
    const drop = 4 * u;
    const bh = h - drop;
    roundBox(c, 0, drop, w, bh, 14 * u, { fill: '#0c1c30' });
    roundBox(c, 0, 0, w, bh, 14 * u, {
      fill: vGradient(c, 0, bh, [
        [0, '#2d4f73'],
        [1, '#1b3352'],
      ]),
      stroke: 'rgba(255,255,255,0.85)',
      line: 2 * u,
    });
    c.font = font(16 * fu, 800);
    const tw = c.measureText(label).width;
    const is = 19 * fu;
    const gap = 8 * u;
    const x = (w - (is + gap + tw)) / 2;
    if (icon === 'gear') iconGear(c, x + is / 2, bh / 2, is, '#ffffff', '#24425f');
    else iconExit(c, x + is / 2, bh / 2, is, '#ffffff');
    c.fillStyle = '#ffffff';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillText(label, x + is + gap, bh / 2 + u * 0.5);
  }

  // =====================================================================
  // Animation
  // =====================================================================

  update(time: number) {
    const L = this.layout;
    if (!this.built || !L) return;
    const t = time / 1000;
    const still = this.state.still;

    // Décor : léger zoom lent en portrait (pas en paysage, où les boutons sont dans l'image)
    const zoom = L.mode === 'mobile' && !still ? 1 + 0.035 * wave(t, 24) : 1;
    const bcx = L.bg.x + L.bg.w / 2;
    const bcy = L.bg.y + L.bg.h / 2;
    const k = (L.bg.w / L.bg.iw) * zoom;
    this.bg.setPosition(bcx, bcy).setDisplaySize(L.bg.w * zoom, L.bg.h * zoom);
    const map = (px: number, py: number) => ({ x: bcx + (px - L.bg.iw / 2) * k, y: bcy + (py - L.bg.ih / 2) * k });

    // Remous de la fontaine
    this.ripples.forEach((img, i) => {
      if (still) return img.setVisible(false);
      const p = map(L.fountain.x, L.fountain.y);
      const q = (t / 2.7 + i / 3) % 1;
      const sc = (0.4 + 1.1 * (1 - Math.pow(1 - q, 2))) * L.fountain.k * k;
      img.setVisible(true).setPosition(p.x, p.y).setDisplaySize(60 * sc, 22 * sc).setAlpha(0.8 * (1 - q));
    });

    // Colombes qui traversent le ciel
    this.birds.forEach((img, i) => {
      if (still) return img.setVisible(false);
      const dur = 16 + i * 5;
      const q = ((t + i * 7) / dur) % 1;
      const dir = i % 2 === 0 ? 1 : -1;
      const span = this.W + 200;
      const x = dir > 0 ? -100 + span * q : this.W + 100 - span * q;
      const y = map(0, L.birds[i] ?? 100).y + Math.sin(t * 1.4 + i) * 6;
      const frame = BIRD_FRAMES[Math.floor((t / 0.6) * 6 + i) % 6];
      if (frame && img.texture.key !== frame && this.textures.exists(frame)) img.setTexture(frame);
      const bw = (i === 2 ? 46 : 60) * Math.max(0.6, Math.min(1.2, k * 1.3));
      img.setVisible(true).setPosition(x, y).setDisplaySize(bw, bw / 2).setFlipX(dir < 0);
    });

    // Entrée des éléments
    const intro = (name: ButtonName | 'logo') => {
      if (still) return { dx: 0, dy: 0, a: 1 };
      const conf = INTRO[name];
      const q = Math.max(0, Math.min(1, (t - this.introAt - conf.delay) / INTRO_DUR));
      const e = easeOutBack(q);
      return { dx: conf.dx * (1 - e), dy: conf.dy * (1 - e), a: Math.min(1, q * 2.5) };
    };

    // Logo qui flotte, rayons qui tournent, étincelles
    if (L.logo) {
      const f = still ? 0 : wave(t, 3.2) * 6;
      const i = intro('logo');
      const lx = L.logo.x + L.logo.w / 2;
      const ly = L.logo.y + L.logo.h / 2 + i.dy - f;
      this.logo.setPosition(lx, ly).setDisplaySize(L.logo.w, L.logo.h).setAlpha(i.a);
      const rs = L.logo.w * 1.35;
      this.rays
        .setVisible(!still)
        .setPosition(lx, L.logo.y + L.logo.h * 0.42 + i.dy - f)
        .setDisplaySize(rs, rs)
        .setRotation(t * 0.12)
        .setAlpha(0.28 * i.a * (0.75 + 0.25 * wave(t, 4)));
    }
    this.sparks.forEach((img, n) => {
      const sp = SPARKS[n];
      if (still) return img.setVisible(false);
      const tw = 1 - wave(t, 2.2 + (n % 3) * 0.5, -sp.d);
      const size = 16 * sp.s * (0.4 + 0.6 * tw) * Math.max(0.8, L.u);
      img
        .setVisible(true)
        .setPosition(L.sparkle.x + L.sparkle.w * sp.x, L.sparkle.y + L.sparkle.h * sp.y)
        .setDisplaySize(size, size)
        .setRotation(t * 0.8 + n)
        .setAlpha(tw);
    });

    // Boutons : entrée, appui, « Commencer » qui pulse avec un halo
    for (const [name, img] of this.buttons) {
      const r = L.rects[name];
      const i = intro(name);
      const down = this.pressed === name ? 3 * L.u : 0;
      let scale = 1;
      if (name === 'start' && !still) scale = 1 + 0.03 * wave(t, 2);
      if (this.pressed === name) scale *= 0.97;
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
      .setAlpha(gi.a * (0.25 + 0.3 * wave(t, 2)));
  }
}
