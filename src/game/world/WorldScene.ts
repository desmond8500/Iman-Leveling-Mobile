import Phaser from 'phaser';
import { WORLD_H, WORLD_PLACES, WORLD_SPRITES, WORLD_W, worldArt, worldElement, type WorldPlace } from '@/data/world';
import { ambArt } from '@/game/city/ambience';
import { fitText, font, roundBox, vGradient, wave } from '@/game/core/canvasKit';
import type { FittingScene } from '@/game/core/createGame';
import type { WorldCallbacks, WorldViewState } from './types';

/**
 * La carte du monde dessinée avec Phaser : le terrain (montagnes, forêt, rivière, désert, mer),
 * les bâtiments de la planche posés dessus (Ville Lumière, maison, bibliothèque, université,
 * marché, centre de santé, atelier, ferme, port…), les étiquettes des lieux, le héros et le
 * « ! » de la quête en cours. Vue de dessus en trois quarts : les éléments sont triés par leur pied.
 * On glisse pour parcourir la carte (molette sur ordinateur), on touche un lieu pour y aller.
 * Coordonnées du monde = pixels du terrain (1672 × 941).
 */

const DRAG_START = 8;
/** Résolution des étiquettes dessinées (×2 pour rester nettes quand on zoome). */
const LABEL_RES = 2;
const D = { terrain: 0, sprites: 10, tint: 2000, fx: 2001, labels: 2100, me: 2200 } as const;
/** Points de la mer où l'eau scintille. */
const SPARKLES = Array.from({ length: 26 }, (_, i) => {
  const t = (i * 0.618) % 1;
  return i % 3 === 0 ? { x: 1220 + t * 440, y: 700 + ((i * 37) % 120), d: i * 0.37 } : { x: 60 + t * 1600, y: 860 + ((i * 29) % 70), d: i * 0.37 };
});
/** Bas des cascades du terrain (gouttes). */
const FALLS = [
  { x: 735, y: 770 },
  { x: 1180, y: 585 },
  { x: 440, y: 430 },
];
const BIRD_FRAMES = Array.from({ length: 6 }, (_, i) => ambArt(`colombe-${i}`));

type Img = Phaser.GameObjects.Image;
type Rect = { x: number; y: number; w: number; h: number };

interface Label {
  place: WorldPlace;
  img: Img;
  rect: Rect;
  sig: string;
}

export class WorldScene extends Phaser.Scene implements FittingScene {
  private state: WorldViewState;
  private readonly cb: WorldCallbacks;
  private alive = true;
  private built = false;

  private sprites: Array<{ img: Img; def: (typeof WORLD_SPRITES)[number]; base: Rect }> = [];
  private labels: Label[] = [];
  private tint!: Phaser.GameObjects.Rectangle;
  private glow!: Img;
  private bubble!: Img;
  private me!: Img;
  private meKey = '';
  private sparkles: Img[] = [];
  private drops: Img[] = [];
  private birds: Img[] = [];

  private dragFrom: { x: number; y: number; sx: number; sy: number } | null = null;
  private dragging = false;
  private hovered = '';
  private centered = false;

  constructor(init: { state: WorldViewState; callbacks: WorldCallbacks }) {
    super({ key: 'world' });
    this.state = init.state;
    this.cb = init.callbacks;
  }

  setState(next: WorldViewState) {
    const portraitChanged = next.portrait !== this.state.portrait;
    this.state = next;
    if (!this.built) return;
    if (portraitChanged) void this.loadPortrait().then(() => this.paintMe());
    this.paintLabels();
  }

  fit(width: number, height: number) {
    const cam = this.cameras.main;
    cam.setSize(width, height);
    cam.setZoom(Math.max(width / WORLD_W, height / WORLD_H));
    cam.setBounds(0, 0, WORLD_W, WORLD_H);
    if (this.built) this.centerOnQuest();
  }

  // =====================================================================
  // Chargement et construction
  // =====================================================================

  create() {
    this.events.once(Phaser.Scenes.Events.DESTROY, () => (this.alive = false));
    this.cameras.main.setBackgroundColor('#2f7fd4');
    this.fit(this.scale.width, this.scale.height);
    this.makeTextures();
    this.load.image('world:terrain', worldArt('terrain'));
    for (const s of new Set(WORLD_SPRITES.map((d) => d.sprite))) this.load.image(`world:${s}`, worldElement(s));
    for (const p of new Set(WORLD_PLACES.map((d) => d.pin))) this.load.image(`world:pin-${p}`, worldArt(`pin-${p}`));
    for (const u of BIRD_FRAMES) if (u) this.load.image(u, u);
    if (this.state.portrait) this.load.image(`world:me:${this.state.portrait}`, this.state.portrait);
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      if (!this.alive) return;
      this.build();
      this.built = true;
      this.paintMe();
      this.paintLabels();
      this.centerOnQuest();
      this.cb.ready();
    });
    this.load.start();
  }

  private loadPortrait(): Promise<void> {
    const k = `world:me:${this.state.portrait}`;
    if (!this.state.portrait || this.textures.exists(k)) return Promise.resolve();
    return new Promise((resolve) => {
      this.load.image(k, this.state.portrait);
      this.load.once(Phaser.Loader.Events.COMPLETE, () => resolve());
      this.load.start();
    });
  }

  private canvas(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
    if (this.textures.exists(key)) return;
    const tex = this.textures.createCanvas(key, w, h);
    if (!tex) return;
    draw(tex.context);
    tex.refresh();
  }

  private makeTextures() {
    this.canvas('world:star', 32, 32, (c) => {
      c.translate(16, 16);
      c.fillStyle = '#ffffff';
      c.shadowColor = 'rgba(220, 245, 255, 0.9)';
      c.shadowBlur = 6;
      c.beginPath();
      const k = 2.3;
      const pts = [0, -6, 1.2, -1.2, 6, 0, 1.2, 1.2, 0, 6, -1.2, 1.2, -6, 0, -1.2, -1.2];
      c.moveTo(pts[0] * k, pts[1] * k);
      for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i] * k, pts[i + 1] * k);
      c.closePath();
      c.fill();
    });
    this.canvas('world:glow', 256, 256, (c) => {
      const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,236,140,0.85)');
      g.addColorStop(0.5, 'rgba(255,215,80,0.35)');
      g.addColorStop(1, 'rgba(255,210,60,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
    });
    // Bulle « ! » de la quête
    this.canvas('world:quest', 112, 128, (c) => {
      c.scale(2, 2);
      c.shadowColor = 'rgba(0,0,0,0.35)';
      c.shadowOffsetY = 3;
      c.beginPath();
      c.arc(28, 26, 22, 0, Math.PI * 2);
      c.moveTo(20, 44);
      c.lineTo(28, 60);
      c.lineTo(36, 44);
      c.fillStyle = '#ffcf2e';
      c.fill();
      c.shadowColor = 'transparent';
      c.lineWidth = 3;
      c.strokeStyle = '#8a5200';
      c.beginPath();
      c.arc(28, 26, 22, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = '#5a3500';
      c.font = font(30);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('!', 28, 28);
    });
  }

  private build() {
    this.add.image(0, 0, 'world:terrain').setOrigin(0, 0).setDisplaySize(WORLD_W, WORLD_H).setDepth(D.terrain);

    this.glow = this.add.image(0, 0, 'world:glow').setBlendMode(Phaser.BlendModes.SCREEN).setVisible(false);

    // Bâtiments et décor, triés par leur pied (vue de dessus en trois quarts)
    for (const def of WORLD_SPRITES) {
      const img = this.add.image(def.x, def.y, `world:${def.sprite}`).setOrigin(0.5, 1).setFlipX(!!def.flip);
      const h = (def.w * img.frame.height) / img.frame.width;
      img.setDisplaySize(def.w, h).setDepth(D.sprites + def.y / 10);
      this.sprites.push({ img, def, base: { x: def.x - def.w / 2, y: def.y - h, w: def.w, h } });
    }

    // Eau qui scintille, gouttes des cascades, colombes
    for (let i = 0; i < SPARKLES.length; i++) this.sparkles.push(this.add.image(0, 0, 'world:star').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(D.sprites - 1));
    for (let i = 0; i < FALLS.length * 3; i++) this.drops.push(this.add.image(0, 0, 'world:star').setBlendMode(Phaser.BlendModes.SCREEN).setDepth(D.sprites - 1));
    for (let i = 0; i < 3; i++) this.birds.push(this.add.image(0, 0, BIRD_FRAMES[0]).setDepth(D.fx));

    // Lumière de l'heure (aube, crépuscule, nuit)
    this.tint = this.add.rectangle(0, 0, WORLD_W, WORLD_H, 0x000000, 0).setOrigin(0, 0).setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(D.tint);

    for (const place of WORLD_PLACES) {
      const img = this.add.image(place.tag.x, place.tag.y, '__DEFAULT').setDepth(D.labels + (place.id === 'ville' ? 1 : 0));
      this.labels.push({ place, img, rect: { x: 0, y: 0, w: 0, h: 0 }, sig: '' });
    }
    this.bubble = this.add.image(0, 0, 'world:quest').setDisplaySize(56, 64).setDepth(D.me + 1);
    this.me = this.add.image(0, 0, '__DEFAULT').setDepth(D.me);
    this.setupInput();
  }

  /** Médaillon du héros avec une pointe, posé sur la carte. */
  private paintMe() {
    const src = `world:me:${this.state.portrait}`;
    const key = `world:me-pin:${this.state.portrait}`;
    this.canvas(key, 128, 150, (c) => {
      c.scale(2, 2);
      c.shadowColor = 'rgba(0,0,0,0.4)';
      c.shadowOffsetY = 3;
      c.shadowBlur = 3;
      c.beginPath();
      c.arc(32, 30, 27, 0, Math.PI * 2);
      c.moveTo(22, 52);
      c.lineTo(32, 70);
      c.lineTo(42, 52);
      c.fillStyle = '#ffffff';
      c.fill();
      c.shadowColor = 'transparent';
      c.save();
      c.beginPath();
      c.arc(32, 30, 23, 0, Math.PI * 2);
      c.fillStyle = '#cfeefa';
      c.fill();
      c.clip();
      if (this.textures.exists(src)) c.drawImage(this.textures.get(src).getSourceImage() as CanvasImageSource, 9, 7, 46, 46);
      c.restore();
      c.lineWidth = 3;
      c.strokeStyle = '#f6c544';
      c.beginPath();
      c.arc(32, 30, 24.5, 0, Math.PI * 2);
      c.stroke();
    });
    if (this.meKey && this.meKey !== key && this.textures.exists(this.meKey)) {
      this.me.setTexture(key);
      this.textures.remove(this.meKey);
    }
    this.me.setTexture(key).setDisplaySize(64, 75).setOrigin(0.5, 1);
    this.meKey = key;
  }

  /** Étiquettes des lieux : médaillon avec l'épingle, nom, sous-titre ; cadenas si fermé. */
  private paintLabels() {
    const s = this.state;
    const R = LABEL_RES;
    for (const l of this.labels) {
      const p = l.place;
      const open = s.open.includes(p.id);
      const main = p.id === 'ville';
      const sig = `${open}|${main}`;
      if (sig === l.sig) continue;
      l.sig = sig;
      const h = main ? 58 : 48;
      const nameSize = main ? 20 : 15;
      const subSize = main ? 12 : 10.5;
      const measure = document.createElement('canvas').getContext('2d');
      let tw = 120;
      if (measure) {
        measure.font = font(nameSize);
        tw = measure.measureText(p.name).width;
        measure.font = font(subSize, 700);
        tw = Math.max(tw, measure.measureText(open ? p.sub : 'Bientôt').width);
      }
      const icon = h - 8;
      const w = Math.ceil(Math.min(260, 4 + icon + 10 + tw + (open ? 16 : 34)));
      const key = `world:label:${p.id}:${sig}`;
      this.canvas(key, (w + 6) * R, (h + 6) * R, (c) => {
        c.scale(R, R);
        roundBox(c, 1, 1, w, h, h / 2, {
          fill: vGradient(c, 1, h, open ? [
            [0, '#237a48'],
            [1, '#0f4a2a'],
          ] : [
            [0, '#4b5b55'],
            [1, '#2c3833'],
          ]),
          stroke: open ? '#f0c64a' : '#b8b8a8',
          line: 2.5,
          shadow: { color: 'rgba(0,0,0,0.4)', dy: 3, blur: 2 },
        });
        // Médaillon de l'épingle
        const cx = 1 + 4 + icon / 2;
        const cy = 1 + h / 2;
        c.beginPath();
        c.arc(cx, cy, icon / 2, 0, Math.PI * 2);
        c.fillStyle = open ? '#fff6d8' : '#d9d9d0';
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = open ? '#f0c64a' : '#9a9a90';
        c.stroke();
        const pin = `world:pin-${p.pin}`;
        if (this.textures.exists(pin)) {
          const src = this.textures.get(pin).getSourceImage() as CanvasImageSource & { width: number; height: number };
          const k = (icon * 0.78) / Math.max(src.width, src.height);
          c.globalAlpha = open ? 1 : 0.6;
          c.drawImage(src, cx - (src.width * k) / 2, cy - (src.height * k) / 2, src.width * k, src.height * k);
          c.globalAlpha = 1;
        }
        // Textes
        const x0 = 1 + 4 + icon + 8;
        const maxW = w - (x0 - 1) - (open ? 12 : 30);
        c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
        c.fillStyle = '#ffffff';
        c.font = font(nameSize);
        fitText(c, p.name, x0, cy + (main ? 1 : 0), maxW);
        c.fillStyle = open ? '#d9f5c4' : '#d0d0c8';
        c.font = font(subSize, 700);
        fitText(c, open ? p.sub : 'Bientôt', x0, cy + subSize + 3, maxW);
        if (!open) {
          c.font = font(15);
          c.fillText('🔒', 1 + w - 26, cy + 6);
        }
      });
      l.img.setTexture(key).setDisplaySize(w + 6, h + 6);
      l.rect = { x: p.tag.x - (w + 6) / 2, y: p.tag.y - (h + 6) / 2, w: w + 6, h: h + 6 };
    }
  }

  /** On arrive centré sur le lieu de la quête (la maison au début du parcours). */
  private centerOnQuest() {
    const p = WORLD_PLACES.find((x) => x.id === this.state.quest) ?? WORLD_PLACES[0];
    this.cameras.main.centerOn(p.area.x + p.area.w / 2, p.area.y + p.area.h / 2);
    this.centered = true;
  }

  // =====================================================================
  // Animation
  // =====================================================================

  update(time: number) {
    if (!this.built) return;
    const t = time / 1000;
    const s = this.state;
    const still = s.still;

    this.tint.setFillStyle(Phaser.Display.Color.HexStringToColor(s.tint.color || '#000000').color, s.tint.opacity || 0);

    // Arbres et bannières au vent, bateau qui tangue
    for (const { img, def } of this.sprites) {
      if (still) {
        img.setAngle(0).setY(def.y);
        continue;
      }
      if (def.sway) img.setAngle(Math.sin(t * 1.2 + def.x * 0.03) * def.sway);
      if (def.float) img.setAngle(Math.sin(t * 1.1) * 3).setY(def.y + Math.sin(t * 1.6) * 2.5);
    }

    // Bâtiment choisi ou survolé : halo doré qui respire
    const focus = this.hovered || s.picked;
    const target = this.sprites.find((x) => x.def.place === focus && x.def.w >= 100);
    if (target) {
      const b = target.base;
      const k = still ? 1 : 1 + 0.05 * wave(t, 1.6);
      this.glow
        .setVisible(true)
        .setPosition(b.x + b.w / 2, b.y + b.h * 0.6)
        .setDisplaySize(b.w * 1.5 * k, b.h * 1.3 * k)
        .setDepth(target.img.depth - 0.01)
        .setAlpha(0.6);
    } else this.glow.setVisible(false);

    this.sparkles.forEach((img, i) => {
      if (still) return img.setVisible(false);
      const sp = SPARKLES[i];
      const tw = 1 - wave(t, 2.4 + (i % 4) * 0.4, sp.d);
      img.setVisible(true).setPosition(sp.x, sp.y).setDisplaySize(14 * tw, 14 * tw).setAlpha(0.8 * tw);
    });
    this.drops.forEach((img, i) => {
      if (still) return img.setVisible(false);
      const f = FALLS[Math.floor(i / 3)];
      const q = (t / 1.2 + (i % 3) / 3) % 1;
      img
        .setVisible(true)
        .setPosition(f.x + ((i % 3) - 1) * 14, f.y - 6 - q * 12)
        .setDisplaySize(12 * (1 - q), 12 * (1 - q))
        .setAlpha(1 - q);
    });
    this.birds.forEach((img, i) => {
      if (still) return img.setVisible(false);
      const dur = 22 + i * 6;
      const q = ((t + i * 9) / dur) % 1;
      const dir = i % 2 === 0 ? 1 : -1;
      const x = dir > 0 ? -80 + (WORLD_W + 160) * q : WORLD_W + 80 - (WORLD_W + 160) * q;
      const frame = BIRD_FRAMES[Math.floor((t / 0.6) * 6 + i) % 6];
      if (frame && img.texture.key !== frame && this.textures.exists(frame)) img.setTexture(frame);
      img.setVisible(true).setPosition(x, 50 + i * 35 + Math.sin(t + i) * 6).setDisplaySize(52, 26).setFlipX(dir < 0);
    });

    // Étiquettes : celle de la quête pulse doucement
    for (const l of this.labels) {
      const pulse = l.place.id === s.quest && !still ? 1 + 0.04 * wave(t, 1.4) : 1;
      l.img.setScale((l.rect.w / l.img.frame.width) * pulse, (l.rect.h / l.img.frame.height) * pulse);
    }

    // « ! » au-dessus du lieu de la quête, héros à côté
    const q = WORLD_PLACES.find((x) => x.id === s.quest);
    if (q) {
      const sp = this.sprites.find((x) => x.def.place === q.id && x.def.w >= 100);
      const top = sp ? sp.base : q.area;
      const bob = still ? 0 : Math.abs(Math.sin(t * 3)) * 8;
      this.bubble.setVisible(true).setPosition(top.x + top.w / 2, top.y - 26 - bob);
      this.me.setVisible(true).setPosition(top.x + top.w * 0.08, top.y + top.h * 0.95 - (still ? 0 : wave(t, 1.8) * 3));
    } else {
      this.bubble.setVisible(false);
      this.me.setVisible(false);
    }
  }

  // =====================================================================
  // Toucher : appui = lieu, glisser = parcourir la carte
  // =====================================================================

  private setupInput() {
    const cam = () => this.cameras.main;
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      this.dragFrom = { x: p.x, y: p.y, sx: cam().scrollX, sy: cam().scrollY };
      this.dragging = false;
    });
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      const from = this.dragFrom;
      if (from && p.isDown) {
        const dx = p.x - from.x;
        const dy = p.y - from.y;
        if (!this.dragging && Math.hypot(dx, dy) > DRAG_START * (this.game.scale.displayScale.x || 1)) this.dragging = true;
        if (this.dragging) cam().setScroll(from.sx - dx / cam().zoom, from.sy - dy / cam().zoom);
        return;
      }
      const id = this.hitAt(p) ?? '';
      this.input.setDefaultCursor(id ? 'pointer' : 'default');
      this.hovered = id;
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, (p: Phaser.Input.Pointer) => {
      const wasDrag = this.dragging;
      this.dragFrom = null;
      this.dragging = false;
      if (wasDrag) return;
      const id = this.hitAt(p);
      if (id) this.cb.place(id);
    });
    this.input.on(Phaser.Input.Events.POINTER_WHEEL, (_p: Phaser.Input.Pointer, _o: unknown, dx: number, dy: number) => {
      cam().setScroll(cam().scrollX + (dx || dy) / cam().zoom, cam().scrollY);
    });
  }

  /** Lieu sous le doigt : étiquette, puis bâtiment, puis zone du lieu. */
  private hitAt(p: Phaser.Input.Pointer): string | null {
    if (!this.built) return null;
    const w = this.cameras.main.getWorldPoint(p.x, p.y);
    const inside = (r: Rect) => w.x >= r.x && w.x <= r.x + r.w && w.y >= r.y && w.y <= r.y + r.h;
    for (let i = this.labels.length - 1; i >= 0; i--) if (inside(this.labels[i].rect)) return this.labels[i].place.id;
    const front = [...this.sprites].filter((x) => x.def.place).sort((a, b) => b.def.y - a.def.y);
    for (const sp of front) if (inside(sp.base)) return sp.def.place ?? null;
    for (const pl of WORLD_PLACES) if (inside(pl.area)) return pl.id;
    return null;
  }

  /** Centré une fois (évite de recentrer à chaque redimensionnement après un glissement). */
  get isCentered() {
    return this.centered;
  }
}
