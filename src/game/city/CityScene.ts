import Phaser from 'phaser';
import { spriteSet, type Heading, type SpriteSet } from '@/data/characters';
import { HUB_BUILDINGS, HUB_H, HUB_IMAM, HUB_W, hubBackground, hubSign, type HubBackground, type HubPoint } from '@/data/hub';
import { houseBackground } from '@/data/maison';
import { IMAM } from '@/data/npcs';
import { uiArt } from '@/data/ui';
import { easeInOut, pathLength, pointAlong } from '@/utils/walk';
import {
  ambArt,
  BIRDS,
  CROWNS,
  FK,
  FLAGS,
  FOUNTAIN,
  FOUNTAIN_X,
  FOUNTAIN_Y,
  LAMPS,
  LOOPS,
  parkVisible,
  PIGEONS,
  RIPPLES,
  SCENES,
  STARS,
  VEHICLES,
  WALKERS,
} from './ambience';
import type { FittingScene } from '@/game/core/createGame';
import type { BuildingLook, CityCallbacks, CityCrowdMember, CityViewState } from './types';

/**
 * La Ville Lumière dessinée avec Phaser : fond du moment de la journée, ambiance animée,
 * passants, imam, joueur qui marche, panneaux des bâtiments et tableau de la maison.
 * Coordonnées du monde = pixels du fond (1672 × 941). La caméra remplit l'écran et défile
 * (doigt, molette, ou en suivant le joueur) quand la ville est plus large que l'écran.
 */

/** Taille des personnages (même réglage que CharacterSprite : 16 × px de large, 25 × px de haut). */
const PX = 4.5;
const IMAM_PX = 4.6;
const CROWD_PX = 4.2;
/** Pied du tableau de la maison, au bord gauche du parc. */
export const HOUSE_PIN: HubPoint = { x: 1090, y: 785 };

/** Profondeurs d'affichage, du fond vers l'avant. */
const D = {
  bg: 0,
  highlight: 5,
  back: 10,
  people: 20,
  shade: 40,
  front: 50,
  signs: 60,
  house: 70,
} as const;

/** Distance (pixels de l'écran) à partir de laquelle un appui devient un glissement. */
const DRAG_START = 8;

type Img = Phaser.GameObjects.Image;

interface Actor {
  body: Img;
  shadow: Img | null;
  set: SpriteSet;
  px: number;
  phase: number;
}

interface Badge {
  sign: Img;
  badge: Img;
  look: BuildingLook | null;
}

/** Une image animée par une suite d'images (`frames`) et/ou un déplacement calculé à chaque image. */
interface Mover {
  img: Img;
  /** Visible selon l'état de la ville. */
  show: (s: CityViewState) => boolean;
  /** Mise à jour à l'instant `t` (secondes). */
  tick: (t: number) => void;
  /** Pose immobile (animations coupées). */
  still?: () => void;
  /** Masquée quand les animations sont coupées (circulation, oiseaux…). */
  movingOnly?: boolean;
  /** Ombre ou halo qui suit l'image. */
  extra?: Img[];
}

const keyOf = (url: string) => url;
const frac = (x: number) => x - Math.floor(x);
/** Oscillation douce 0 → 1 → 0 sur une période (secondes). */
const wave = (t: number, period: number, delay = 0) => (1 - Math.cos(((t - delay) / period) * Math.PI * 2)) / 2;

export class CityScene extends Phaser.Scene implements FittingScene {
  private state: CityViewState;
  private readonly cb: CityCallbacks;
  private built = false;
  private alive = true;
  private loadChain: Promise<void> = Promise.resolve();

  // --- Décor ---
  private bg: Img | null = null;
  private bgKey: HubBackground | null = null;
  private crowns: Img[] = [];
  private flags: Img[] = [];
  private highlight!: Phaser.GameObjects.Graphics;
  private hovered = '';
  private shades = new Map<string, Img>();
  private badges = new Map<string, Badge>();
  private house: Img | null = null;
  private houseKey = '';
  private movers: Mover[] = [];

  // --- Personnages ---
  private player!: Actor;
  private imam!: Actor;
  private bubble!: Img;
  private crowd = new Map<string, Actor>();
  private crowdSig = '';
  private pos: HubPoint;
  private heading: Heading = 'down';
  private facing: 1 | -1 = 1;
  private walkJob: { points: HubPoint[]; t0: number; duration: number; done: () => void } | null = null;

  // --- Caméra et toucher ---
  private dragFrom: { x: number; y: number; scrollX: number; scrollY: number } | null = null;
  private dragging = false;
  private following = false;

  constructor(init: { state: CityViewState; callbacks: CityCallbacks; start: HubPoint }) {
    super({ key: 'city' });
    this.state = init.state;
    this.cb = init.callbacks;
    this.pos = { ...init.start };
  }

  // =====================================================================
  // Interface pour l'application
  // =====================================================================

  /** Nouvel état décidé par l'application. */
  setState(next: CityViewState) {
    const before = this.state;
    this.state = next;
    if (!this.built) return;
    void this.need(this.urlsFor(next)).then(() => this.sync(before));
  }

  /** Position actuelle du joueur. */
  get playerPos(): HubPoint {
    return { ...this.pos };
  }

  get isWalking() {
    return this.walkJob !== null;
  }

  /** Le joueur suit la ligne brisée ; la promesse se résout à l'arrivée. */
  walk(points: HubPoint[], speed: number): Promise<void> {
    this.walkJob = null;
    if (points.length < 2 || this.state.still || !this.built) {
      if (points.length) this.pos = { ...points[points.length - 1] };
      this.placeActors();
      this.focus(this.pos);
      return Promise.resolve();
    }
    const duration = Math.max(0.35, pathLength(points) / (speed * this.state.walkFactor)) * 1000;
    this.pos = { ...points[0] };
    this.following = true;
    return new Promise((resolve) => {
      this.walkJob = { points, t0: this.time.now, duration, done: resolve };
    });
  }

  /** Téléporte le joueur (sans résoudre une marche en cours). */
  place(p: HubPoint) {
    this.walkJob = null;
    this.pos = { ...p };
    this.placeActors();
  }

  /** Centre la caméra sur un point (glissé si `smooth`). */
  focus(p: HubPoint, smooth = false) {
    if (!this.built) return;
    const cam = this.cameras.main;
    this.following = false;
    if (smooth && !this.state.still) cam.pan(p.x, p.y, 450, 'Sine.easeInOut', true);
    else cam.centerOn(p.x, p.y);
  }

  /** Nouvelle taille de l'écran (pixels du canevas). */
  fit(width: number, height: number, _ratio = 1) {
    const cam = this.cameras.main;
    cam.setSize(width, height);
    // La ville remplit l'écran : sur téléphone, toute la hauteur et on fait défiler la largeur.
    cam.setZoom(Math.max(width / HUB_W, height / HUB_H));
    cam.setBounds(0, 0, HUB_W, HUB_H);
    cam.centerOn(this.pos.x, this.pos.y);
  }

  // =====================================================================
  // Chargement
  // =====================================================================

  /** Charge les images manquantes (les adresses servent de clés de texture). */
  private need(urls: string[]): Promise<void> {
    this.loadChain = this.loadChain.then(
      () =>
        new Promise<void>((resolve) => {
          const missing = [...new Set(urls)].filter((u) => u && !this.textures.exists(keyOf(u)));
          if (!missing.length) return resolve();
          for (const u of missing) this.load.image(keyOf(u), u);
          this.load.once(Phaser.Loader.Events.COMPLETE, () => resolve());
          this.load.start();
        }),
    );
    return this.loadChain;
  }

  private spriteUrls(id: string): string[] {
    const s = spriteSet(id);
    const urls = [s.idle, s.turned, s.walk[0], s.walk[1]];
    if (s.walkDirs) for (const d of Object.values(s.walkDirs)) urls.push(...d);
    return urls;
  }

  /** Images nécessaires pour un état de la ville. */
  private urlsFor(s: CityViewState): string[] {
    return [
      hubBackground(s.background),
      houseBackground(s.background),
      ...this.spriteUrls(s.avatarId),
      ...s.crowd.flatMap((c) => this.spriteUrls(c.sprite)),
    ];
  }

  /** Images du décor, chargées une seule fois. */
  private staticUrls(): string[] {
    const anim: string[] = [];
    FOUNTAIN.forEach((_, i) => anim.push(ambArt(`fontaine-${i}`)));
    RIPPLES.forEach((_, i) => anim.push(ambArt(`remous-${i}`)));
    for (const v of VEHICLES) for (let i = 0; i < 6; i++) anim.push(ambArt(`${v.kind}-${i}`));
    for (const b of BIRDS) for (let i = 0; i < 6; i++) anim.push(ambArt(`${b.frames}-${i}`));
    for (const l of LOOPS) for (let i = 0; i < 6; i++) anim.push(ambArt(`${l.frames}-${i}`));
    for (const w of WALKERS) for (let i = 0; i < w.n; i++) anim.push(ambArt(`${w.frames}-${i}`));
    for (const p of PIGEONS) anim.push(ambArt(p.img));
    for (const s of SCENES) anim.push(ambArt(s.img));
    anim.push(ambArt('etoile-filante'));
    return [...anim, ...HUB_BUILDINGS.map((b) => hubSign(b.id)), uiArt('bulle-exclamation'), ...this.spriteUrls(IMAM.id)];
  }

  // =====================================================================
  // Cycle de vie de la scène
  // =====================================================================

  create() {
    this.cameras.main.setBackgroundColor('#0f3a31');
    this.fit(this.scale.width, this.scale.height);
    this.makeGeneratedTextures();
    this.setupInput();
    this.events.once(Phaser.Scenes.Events.DESTROY, () => (this.alive = false));
    void this.need([...this.urlsFor(this.state), ...this.staticUrls()]).then(() => {
      if (!this.alive) return;
      this.build();
      this.built = true;
      this.sync(null);
      this.cameras.main.centerOn(this.pos.x, this.pos.y);
      this.cb.ready();
    });
  }

  update(time: number) {
    if (!this.built) return;
    const t = time / 1000;
    const still = this.state.still;

    // Marche du joueur
    const job = this.walkJob;
    if (job) {
      const k = Math.min(1, (time - job.t0) / job.duration);
      const p = pointAlong(job.points, easeInOut(k));
      const dx = p.x - this.pos.x;
      const dy = p.y - this.pos.y;
      if (Math.abs(dx) > 0.01) this.facing = dx >= 0 ? 1 : -1;
      if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) this.heading = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      this.pos = p;
      if (k >= 1) {
        this.walkJob = null;
        job.done();
      }
    }
    if (this.following && !this.dragging) {
      this.cameras.main.centerOn(this.pos.x, this.pos.y);
      if (!this.walkJob) this.following = false;
    }

    this.placeActors();
    this.animateActors(t, still);
    for (const m of this.movers) {
      const on = m.show(this.state) && !(still && m.movingOnly);
      m.img.setVisible(on);
      m.extra?.forEach((e) => e.setVisible(on));
      if (!on) continue;
      if (still) m.still?.();
      else m.tick(t);
    }
    this.animateDecor(t, still);
  }

  // =====================================================================
  // Construction
  // =====================================================================

  /** Textures dessinées au canevas : ombres, halos, étoile, pastilles des panneaux. */
  private makeGeneratedTextures() {
    const canvas = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
      if (this.textures.exists(key)) return;
      const tex = this.textures.createCanvas(key, w, h);
      if (!tex) return;
      draw(tex.context);
      tex.refresh();
    };
    canvas('g:shadow', 64, 20, (c) => {
      c.fillStyle = '#000';
      c.beginPath();
      c.ellipse(32, 10, 31, 9, 0, 0, Math.PI * 2);
      c.fill();
    });
    const radial = (key: string, size: number, stops: Array<[number, string]>) =>
      canvas(key, size, size, (c) => {
        const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        for (const [o, col] of stops) g.addColorStop(o, col);
        c.fillStyle = g;
        c.fillRect(0, 0, size, size);
      });
    radial('g:lamp', 128, [
      [0, 'rgba(255,241,184,0.9)'],
      [0.4, 'rgba(255,200,100,0.35)'],
      [1, 'rgba(255,176,64,0)'],
    ]);
    radial('g:moon', 128, [
      [0, 'rgba(255,255,255,0.55)'],
      [1, 'rgba(201,220,255,0)'],
    ]);
    canvas('g:star', 24, 24, (c) => {
      c.translate(12, 12);
      c.scale(2, 2);
      c.fillStyle = '#fff8d6';
      c.beginPath();
      const pts = [0, -6, 1.4, -1.4, 6, 0, 1.4, 1.4, 0, 6, -1.4, 1.4, -6, 0, -1.4, -1.4];
      c.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      c.closePath();
      c.fill();
    });

    // Pastilles des panneaux, dessinées en double résolution
    const R = 2;
    const font = (size: number) => `900 ${size * R}px 'Arial Rounded MT Bold', Nunito, system-ui, Arial, sans-serif`;
    const disc = (key: string, r: number, fill: string, text: string, size: number, dy: number) =>
      canvas(key, (r + 3) * 2 * R, (r + 3) * 2 * R, (c) => {
        const m = (r + 3) * R;
        c.beginPath();
        c.arc(m, m, r * R, 0, Math.PI * 2);
        c.fillStyle = fill;
        c.fill();
        c.lineWidth = 4 * R;
        c.strokeStyle = '#ffffff';
        c.stroke();
        c.fillStyle = '#ffffff';
        c.font = font(size);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(text, m, m + dy * R);
      });
    disc('g:badge-open', 22, '#f6b81e', '!', 28, 1);
    disc('g:badge-cleared', 19, '#2f9a4a', '✓', 20, 0);
    disc('g:badge-locked', 19, '#6b7a80', '🔒', 18, 0);
    canvas('g:badge-closed', 92 * R, 38 * R, (c) => {
      c.beginPath();
      c.roundRect(2 * R, 2 * R, 88 * R, 34 * R, 17 * R);
      c.fillStyle = '#3a4660';
      c.fill();
      c.lineWidth = 3 * R;
      c.strokeStyle = '#ffffff';
      c.stroke();
      c.fillStyle = '#ffffff';
      c.font = font(19);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('Fermé', 46 * R, 20 * R);
    });

    // Façades éteintes des bâtiments fermés : rectangle arrondi flou
    for (const b of HUB_BUILDINGS) {
      if (!b.shade) continue;
      const pad = 40;
      const s = b.shade;
      canvas(`g:shade-${b.id}`, s.w + pad * 2, s.h + pad * 2, (c) => {
        c.filter = 'blur(14px)';
        c.beginPath();
        c.roundRect(pad, pad, s.w, s.h, 30);
        c.fillStyle = '#0b1438';
        c.fill();
      });
    }
  }

  private build() {
    this.highlight = this.add.graphics().setDepth(D.highlight);

    // Bannières et cimes : découpées dans le fond, elles sont recréées à chaque changement de fond.
    this.buildAmbience();

    // Personnages
    this.imam = this.makeActor(IMAM.id, IMAM_PX, 0, true);
    this.bubble = this.add.image(0, 0, keyOf(uiArt('bulle-exclamation'))).setDisplaySize(48, 47).setDepth(D.people + 2);
    this.player = this.makeActor(this.state.avatarId, PX, 0, true);
    if (this.player.shadow) this.player.shadow.setDisplaySize(56, 18);

    // Panneaux et pastilles
    for (const b of HUB_BUILDINGS) {
      const sign = this.add.image(b.sign.x, b.sign.y, keyOf(hubSign(b.id))).setDisplaySize(190, 56).setDepth(D.signs);
      const badge = this.add.image(b.sign.x + 128, b.sign.y - 22, 'g:badge-open').setScale(0.5).setDepth(D.signs + 1);
      this.badges.set(b.id, { sign, badge, look: null });
      if (b.shade) {
        const pad = 40;
        const shade = this.add
          .image(b.shade.x - pad, b.shade.y - pad, `g:shade-${b.id}`)
          .setOrigin(0, 0)
          .setAlpha(0.6)
          .setBlendMode(Phaser.BlendModes.MULTIPLY)
          .setDepth(D.shade)
          .setVisible(false);
        this.shades.set(b.id, shade);
      }
    }
  }

  private makeActor(id: string, px: number, phase: number, shadow: boolean): Actor {
    const set = spriteSet(id);
    const body = this.add.image(0, 0, keyOf(set.idle)).setOrigin(0.5, 1);
    const sh = shadow ? this.add.image(0, 0, 'g:shadow').setDisplaySize(48, 14).setAlpha(0.28) : null;
    return { body, shadow: sh, set, px, phase };
  }

  /** Taille d'un personnage dans son cadre de 16 × 25 px, ancré aux pieds. */
  private actorScale(a: Actor) {
    return Math.min((16 * a.px) / a.set.w, (25 * a.px) / a.set.h);
  }

  private setActorFrame(a: Actor, url: string, flip: boolean) {
    const key = keyOf(url);
    if (a.body.texture.key !== key && this.textures.exists(key)) a.body.setTexture(key);
    a.body.setFlipX(flip);
  }

  /** Respiration : légère compression verticale, ancrée aux pieds. */
  private breathe(a: Actor, t: number, still: boolean) {
    const s = this.actorScale(a);
    const k = still ? 0 : wave(t, 2.4, a.phase * 0.37) * 0.015;
    a.body.setDisplaySize(a.set.w * s * (1 + k), a.set.h * s * (1 - k));
  }

  private stand(a: Actor, at: HubPoint) {
    a.body.setPosition(at.x, at.y + 0.5 * a.px);
    a.body.setDepth(D.people + at.y / 1000);
    a.shadow?.setPosition(at.x, at.y).setDepth(D.people + at.y / 1000 - 0.0001);
  }

  private placeActors() {
    if (!this.built) return;
    this.stand(this.player, this.pos);
    this.stand(this.imam, HUB_IMAM);
  }

  private animateActors(t: number, still: boolean) {
    // Joueur : marche dans la direction suivie, sinon il respire.
    const p = this.player;
    if (this.walkJob) {
      const dirs = p.set.walkDirs;
      if (dirs) {
        const frames = dirs[this.heading];
        this.setActorFrame(p, frames[Math.floor(t / 0.13) % frames.length], false);
      } else {
        this.setActorFrame(p, p.set.walk[Math.floor(t / 0.18) % 2], this.facing !== p.set.turnedFaces);
      }
      const s = this.actorScale(p);
      p.body.setDisplaySize(p.set.w * s, p.set.h * s);
    } else {
      this.setActorFrame(p, p.set.idle, false);
      this.breathe(p, t, still);
    }

    // Imam : tourné vers le joueur, bulle « ! » qui flotte au-dessus de lui.
    const imamFacing = this.pos.x < HUB_IMAM.x ? -1 : 1;
    this.setActorFrame(this.imam, this.imam.set.turned, imamFacing !== this.imam.set.turnedFaces);
    this.breathe(this.imam, t, still);
    this.bubble.setPosition(HUB_IMAM.x + 30, HUB_IMAM.y - 132 - (still ? 0 : wave(t, 1.6) * 4));

    for (const a of this.crowd.values()) this.breathe(a, t, still);
  }

  // =====================================================================
  // Synchronisation avec l'état de l'application
  // =====================================================================

  private sync(before: CityViewState | null) {
    const s = this.state;
    this.syncBackground(s.background);
    this.syncHouse(s.background);

    if (!before || before.avatarId !== s.avatarId) {
      this.player.set = spriteSet(s.avatarId);
      this.setActorFrame(this.player, this.player.set.idle, false);
    }

    // Passants : recréés quand la liste change
    const sig = s.crowd.map((c) => `${c.key}:${c.sprite}:${c.facing}`).join('|');
    if (sig !== this.crowdSig) {
      this.crowdSig = sig;
      for (const a of this.crowd.values()) {
        a.body.destroy();
        a.shadow?.destroy();
      }
      this.crowd.clear();
      for (const c of s.crowd) this.crowd.set(c.key, this.makeCrowd(c));
    }

    // Panneaux : pastille selon l'état, façade éteinte la nuit quand c'est fermé
    for (const b of HUB_BUILDINGS) {
      const look = s.buildings[b.id] ?? 'link';
      const entry = this.badges.get(b.id);
      if (entry && entry.look !== look) {
        entry.look = look;
        entry.badge.setVisible(look !== 'link');
        if (look !== 'link') entry.badge.setTexture(`g:badge-${look}`);
      }
      this.shades.get(b.id)?.setVisible(s.dark && look === 'closed');
    }
    this.drawHighlight();
  }

  private makeCrowd(c: CityCrowdMember): Actor {
    const a = this.makeActor(c.sprite, CROWD_PX, c.phase, !c.ownShadow);
    this.setActorFrame(a, a.set.turned, c.facing !== a.set.turnedFaces);
    this.stand(a, c.at);
    return a;
  }

  /** Fondu entre l'ancien fond et le nouveau. */
  private syncBackground(key: HubBackground) {
    if (this.bgKey === key) return;
    const tex = keyOf(hubBackground(key));
    if (!this.textures.exists(tex)) return;
    const old = this.bg;
    const img = this.add.image(0, 0, tex).setOrigin(0, 0).setDisplaySize(HUB_W, HUB_H).setDepth(D.bg + 0.1);
    this.bg = img;
    this.bgKey = key;
    if (old && !this.state.still) {
      img.setAlpha(0);
      old.setDepth(D.bg);
      this.tweens.add({ targets: img, alpha: 1, duration: 1500, ease: 'Sine.easeInOut', onComplete: () => old.destroy() });
    } else {
      old?.destroy();
    }
    this.cutFromBackground(tex);
  }

  /** Cimes des arbres et bannières : morceaux du fond qui bougent avec le vent. */
  private cutFromBackground(bgTex: string) {
    const texture = this.textures.get(bgTex);
    const source = texture.getSourceImage() as CanvasImageSource & { width: number; height: number };
    const sx = source.width / HUB_W;
    const sy = source.height / HUB_H;

    CROWNS.forEach((c, i) => {
      const key = `crown:${bgTex}:${i}`;
      if (!this.textures.exists(key)) {
        const ct = this.textures.createCanvas(key, c.rx * 2, c.ry * 2);
        if (ct) {
          const ctx = ct.context;
          ctx.beginPath();
          ctx.ellipse(c.rx, c.ry, c.rx, c.ry, 0, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(source, (c.x - c.rx) * sx, (c.y - c.ry) * sy, c.rx * 2 * sx, c.ry * 2 * sy, 0, 0, c.rx * 2, c.ry * 2);
          ct.refresh();
        }
      }
      this.crowns[i]?.setTexture(key);
    });

    FLAGS.forEach((f, i) => {
      const frame = `flag-${i}`;
      if (!texture.has(frame)) texture.add(frame, 0, f.x * sx, f.y * sy, f.w * sx, f.h * sy);
      this.flags[i]?.setTexture(bgTex, frame).setDisplaySize(f.w, f.h);
    });
  }

  /** Tableau sur pied qui mène à la maison familiale, avec la maison du moment de la journée. */
  private syncHouse(key: HubBackground) {
    const picUrl = houseBackground(key);
    const texKey = `house:${picUrl}`;
    if (this.houseKey === texKey) return;
    const R = 2;
    const W = 200;
    const H = 190;
    if (!this.textures.exists(texKey)) {
      const ct = this.textures.createCanvas(texKey, W * R, H * R);
      if (!ct) return;
      const c = ct.context;
      c.scale(R, R);
      // Origine : pied du poteau en (W/2, H)
      const ox = W / 2;
      const oy = H - 2;
      c.shadowColor = 'rgba(0,0,0,0.35)';
      c.shadowBlur = 4;
      c.shadowOffsetY = 4;
      c.fillStyle = '#6b4a2a';
      c.strokeStyle = '#3b2814';
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(ox - 6, oy - 56, 12, 54, 4);
      c.fill();
      c.stroke();
      c.fillStyle = '#f7ecc8';
      c.strokeStyle = '#5b4521';
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(ox - 98, oy - 182, 196, 136, 18);
      c.fill();
      c.stroke();
      c.shadowColor = 'transparent';
      if (picUrl && this.textures.exists(keyOf(picUrl))) {
        const src = this.textures.get(keyOf(picUrl)).getSourceImage() as CanvasImageSource & { width: number; height: number };
        // Image « couverture » de 184 × 124
        const k = Math.max(184 / src.width, 124 / src.height);
        const cw = 184 / k;
        const ch = 124 / k;
        c.save();
        c.beginPath();
        c.roundRect(ox - 92, oy - 176, 184, 124, 14);
        c.clip();
        c.drawImage(src, (src.width - cw) / 2, (src.height - ch) / 2, cw, ch, ox - 92, oy - 176, 184, 124);
        c.restore();
      }
      c.fillStyle = '#1a5156';
      c.strokeStyle = '#e9f3ef';
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(ox - 62, oy - 70, 124, 34, 17);
      c.fill();
      c.stroke();
      c.fillStyle = '#ffffff';
      c.font = "900 22px 'Arial Rounded MT Bold', Nunito, system-ui, Arial, sans-serif";
      c.textAlign = 'center';
      c.fillText('Maison', ox, oy - 46);
      ct.refresh();
    }
    this.houseKey = texKey;
    if (!this.house) {
      this.house = this.add.image(HOUSE_PIN.x, HOUSE_PIN.y + 2, texKey).setOrigin(0.5, 1).setDisplaySize(W, H).setDepth(D.house);
    } else {
      this.house.setTexture(texKey).setDisplaySize(W, H);
    }
  }

  /** Liseré doré sur le bâtiment survolé ou choisi. */
  private drawHighlight() {
    const g = this.highlight;
    g.clear();
    for (const id of new Set([this.hovered, this.state.selectedId])) {
      const b = HUB_BUILDINGS.find((x) => x.id === id);
      if (!b) continue;
      g.fillStyle(0xffe66e, 0.14);
      g.fillRoundedRect(b.hit.x, b.hit.y, b.hit.w, b.hit.h, 24);
      g.lineStyle(5, 0xffd84a, 1);
      g.strokeRoundedRect(b.hit.x, b.hit.y, b.hit.w, b.hit.h, 24);
    }
  }

  // =====================================================================
  // Ambiance animée
  // =====================================================================

  private frameKeys(name: string, n: number) {
    return Array.from({ length: n }, (_, i) => keyOf(ambArt(`${name}-${i}`)));
  }

  /** Change l'image affichée si elle est différente (évite des changements inutiles). */
  private show(img: Img, key: string) {
    if (img.texture.key !== key && this.textures.exists(key)) img.setTexture(key);
  }

  private buildAmbience() {
    const add = (key: string, depth: number = D.back) => this.add.image(0, 0, this.textures.exists(key) ? key : '__DEFAULT').setDepth(depth);
    const shadow = (alpha = 0.3) => this.add.image(0, 0, 'g:shadow').setAlpha(alpha).setDepth(D.back);

    // Cimes d'arbres qui se balancent (texture posée par cutFromBackground)
    CROWNS.forEach((c, i) => {
      const img = this.add.image(c.x, c.y + c.ry, '__DEFAULT').setOrigin(0.5, 1).setDepth(D.back);
      const period = 3.2 + (i % 4) * 0.5;
      this.crowns.push(img);
      this.movers.push({
        img,
        show: () => true,
        tick: (t) => img.setAngle(-0.8 * Math.cos(((t + i * 0.7) / period) * Math.PI)),
        still: () => img.setAngle(0),
      });
    });

    // Fontaine (8 images) et remous
    const fountain = this.frameKeys('fontaine', 8);
    const fImg = add(fountain[0]).setOrigin(0.5, 1).setPosition(FOUNTAIN_X, FOUNTAIN_Y);
    const fFrame = (i: number) => {
      this.show(fImg, fountain[i]);
      fImg.setDisplaySize(FOUNTAIN[i][0] * FK, FOUNTAIN[i][1] * FK);
      fImg.setTint(this.state.lit ? 0xdadada : 0xffffff);
    };
    this.movers.push({ img: fImg, show: () => true, tick: (t) => fFrame(Math.floor(t / 0.125) % 8), still: () => fFrame(0) });
    RIPPLES.forEach((r, i) => {
      const img = add(keyOf(ambArt(`remous-${i}`)))
        .setPosition(r.x, r.y)
        .setBlendMode(Phaser.BlendModes.SCREEN);
      this.movers.push({
        img,
        movingOnly: true,
        show: () => true,
        tick: (t) => {
          const k = frac((t + i * 0.9) / 2.7);
          const e = 1 - Math.pow(1 - k, 2);
          img.setDisplaySize(60 * (0.4 + 1.1 * e), 22 * (0.4 + 1.1 * e)).setAlpha(0.9 * (1 - k));
        },
      });
    });

    // Circulation sur la route du bas
    for (const v of VEHICLES) {
      const frames = this.frameKeys(v.kind, 6);
      const img = add(frames[0]).setOrigin(0, 0).setDisplaySize(v.w, v.h).setFlipX(v.dir === 'right');
      const sh = shadow().setDisplaySize(v.w * 0.96, 12);
      const beam = add('g:lamp').setDisplaySize(140, 32).setAlpha(0.45).setTint(0xffe9a0).setBlendMode(Phaser.BlendModes.SCREEN);
      this.movers.push({
        img,
        extra: [sh, beam],
        movingOnly: true,
        show: (s) => !s.night || v.night,
        tick: (t) => {
          const k = frac((t - v.delay) / v.speed);
          const x = v.dir === 'right' ? -320 + 2310 * k : 1990 - 2310 * k;
          img.setPosition(x, v.lane - v.h);
          this.show(img, frames[Math.floor(t / 0.08) % 6]);
          sh.setPosition(x + v.w / 2, v.lane);
          beam.setVisible(this.state.lit).setPosition(v.dir === 'right' ? x + v.w + 40 : x - 40, v.lane - v.h * 0.35);
        },
      });
    }

    // Pigeons sur la place, le jour
    for (const p of PIGEONS) {
      const img = add(keyOf(ambArt(p.img))).setOrigin(0.5, 1).setPosition(p.x, p.y).setDisplaySize(p.w, p.h);
      this.movers.push({
        img,
        show: (s) => !s.night,
        tick: (t) => {
          const k = frac((t - p.delay) / 2.2);
          const lerp = (a: number, b: number, from: number, to: number) => a + ((b - a) * (k - from)) / (to - from);
          const deg = k < 0.6 ? 0 : k < 0.7 ? lerp(0, 14, 0.6, 0.7) : k < 0.8 ? lerp(14, 0, 0.7, 0.8) : k < 0.88 ? lerp(0, 10, 0.8, 0.88) : lerp(10, 0, 0.88, 1);
          img.setAngle(deg);
        },
        still: () => img.setAngle(0),
      });
    }

    // Vie du parc : scènes fixes, jeux sur place, promeneurs
    for (const sc of SCENES) {
      const img = add(keyOf(ambArt(sc.img))).setOrigin(0.5, 1).setPosition(sc.x, sc.y).setDisplaySize(sc.w, sc.h);
      this.movers.push({ img, show: (s) => parkVisible(s.park, sc.min), tick: () => undefined });
    }
    for (const l of LOOPS) {
      const frames = this.frameKeys(l.frames, 6);
      const img = add(frames[0]).setOrigin(0.5, 1).setPosition(l.x, l.y).setDisplaySize(l.w, l.h);
      const sh = shadow().setPosition(l.x, l.y - 2).setDisplaySize(l.w * 0.6, 10);
      const frame = (i: number) => this.show(img, frames[i]);
      this.movers.push({ img, extra: [sh], show: (s) => parkVisible(s.park, l.min), tick: (t) => frame(Math.floor((t / l.cycle) * 6) % 6), still: () => frame(0) });
    }
    for (const w of WALKERS) {
      const frames = this.frameKeys(w.frames, w.n);
      const img = add(frames[0]).setOrigin(0.5, 1).setDisplaySize(w.w, w.h);
      const sh = shadow().setDisplaySize(w.w * 0.6, 10);
      this.movers.push({
        img,
        extra: [sh],
        movingOnly: true,
        show: (s) => parkVisible(s.park, w.min),
        tick: (t) => {
          const k = frac((t - w.delay) / w.dur);
          const x = w.from + (w.to - w.from) * k;
          const alpha = k < 0.06 ? k / 0.06 : k > 0.94 ? (1 - k) / 0.06 : 1;
          img.setPosition(x, w.y).setAlpha(alpha);
          sh.setPosition(x, w.y - 2).setAlpha(0.3 * alpha);
          this.show(img, frames[Math.floor((t / w.cycle) * w.n) % w.n]);
        },
      });
    }

    // Bannières au vent (morceaux du fond, accrochées en haut à leur mât)
    FLAGS.forEach((f, i) => {
      const img = this.add.image(f.x, f.y, '__DEFAULT').setOrigin(0, 0).setDepth(D.back);
      this.flags.push(img);
      this.movers.push({
        img,
        show: () => true,
        tick: (t) => {
          const k = wave(t, 3.6, -i * 0.45);
          img.setAngle(-1.5 + 2.7 * k).setDisplaySize(f.w * (0.97 + 0.03 * k), f.h);
        },
        still: () => img.setAngle(0).setDisplaySize(f.w, f.h),
      });
    });

    // --- Couche avant : ciel de nuit, oiseaux, lampadaires ---
    const moon = add('g:moon', D.front).setPosition(1302, 38).setDisplaySize(92, 92);
    this.movers.push({ img: moon, show: (s) => s.night, tick: (t) => moon.setAlpha(0.55 + 0.45 * wave(t, 10)), still: () => moon.setAlpha(1) });
    STARS.forEach((s, i) => {
      const img = add('g:star', D.front).setPosition(s.x, s.y);
      const period = 2 + (i % 5) * 0.6;
      this.movers.push({
        img,
        show: (st) => st.night,
        tick: (t) => {
          const k = 1 - wave(t, period, -s.d);
          img.setAlpha(0.25 + 0.75 * k).setDisplaySize(12 * s.s * (0.6 + 0.4 * k), 12 * s.s * (0.6 + 0.4 * k));
        },
        still: () => img.setAlpha(1).setDisplaySize(12 * s.s, 12 * s.s),
      });
    });
    const shooting = add(keyOf(ambArt('etoile-filante')), D.front).setOrigin(0, 0).setDisplaySize(110, 52);
    this.movers.push({
      img: shooting,
      movingOnly: true,
      show: (s) => s.night,
      tick: (t) => {
        const k = frac(t / 11);
        const m = Math.max(0, Math.min(1, (k - 0.88) / 0.08));
        shooting.setPosition(1480 - 400 * m, 150 * m);
        shooting.setAlpha(k < 0.88 ? 0 : k < 0.9 ? (k - 0.88) / 0.02 : k < 0.96 ? 1 - (k - 0.9) / 0.06 : 0);
      },
    });
    for (const b of BIRDS) {
      const frames = this.frameKeys(b.frames, 6);
      const img = add(frames[0], D.front).setOrigin(0, 0).setDisplaySize(b.w, b.h).setFlipX(b.dir === 'left');
      this.movers.push({
        img,
        movingOnly: true,
        show: (s) => !s.night,
        tick: (t) => {
          const k = frac((t - b.delay) / b.dur);
          img.setPosition(b.dir === 'right' ? -320 + 2310 * k : 1990 - 2310 * k, b.y);
          this.show(img, frames[Math.floor((t / b.cycle) * 6) % 6]);
        },
      });
    }
    LAMPS.forEach((l, i) => {
      const img = add('g:lamp', D.front).setPosition(l.x, l.y).setDisplaySize(68, 68).setBlendMode(Phaser.BlendModes.SCREEN);
      this.movers.push({
        img,
        show: (s) => s.lit,
        tick: (t) => {
          const k = frac((t + i * 0.37) / 3.2);
          img.setAlpha(k < 0.4 ? 0.85 + 0.375 * k : k < 0.55 ? 1 - 2 * (k - 0.4) : k < 0.7 ? 0.7 + 1.67 * (k - 0.55) : 0.95 - 0.33 * (k - 0.7));
        },
        still: () => img.setAlpha(0.9),
      });
    });
    const door = add('g:lamp', D.front).setPosition(838, 285).setDisplaySize(92, 120).setBlendMode(Phaser.BlendModes.SCREEN);
    this.movers.push({ img: door, show: (s) => s.lit, tick: (t) => door.setAlpha(0.55 + 0.45 * wave(t, 8)), still: () => door.setAlpha(1) });
  }

  /** Pastilles « ! » qui battent. */
  private animateDecor(t: number, still: boolean) {
    for (const entry of this.badges.values()) {
      const k = entry.look === 'open' && !still ? wave(t, 1.2) * 0.18 : 0;
      entry.badge.setScale(0.5 * (1 + k));
    }
  }

  // =====================================================================
  // Toucher : appui = choisir, glisser = faire défiler la ville
  // =====================================================================

  private setupInput() {
    const cam = () => this.cameras.main;
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
      this.dragFrom = { x: p.x, y: p.y, scrollX: cam().scrollX, scrollY: cam().scrollY };
      this.dragging = false;
    });
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
      const from = this.dragFrom;
      if (from && p.isDown) {
        const dx = p.x - from.x;
        const dy = p.y - from.y;
        if (!this.dragging && Math.hypot(dx, dy) > DRAG_START * (this.game.scale.displayScale.x || 1)) {
          this.dragging = true;
          this.following = false;
          cam().panEffect.reset();
        }
        if (this.dragging) {
          const z = cam().zoom;
          cam().setScroll(from.scrollX - dx / z, from.scrollY - dy / z);
        }
        return;
      }
      // Survol (souris) : liseré sur le bâtiment et main au-dessus de ce qui se touche
      if (!this.built) return;
      const hit = this.hitAtPointer(p);
      const id = hit?.kind === 'building' ? hit.id : '';
      this.input.setDefaultCursor(hit ? 'pointer' : 'default');
      if (id !== this.hovered) {
        this.hovered = id;
        this.drawHighlight();
      }
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, (p: Phaser.Input.Pointer) => {
      const wasDrag = this.dragging;
      this.dragFrom = null;
      this.dragging = false;
      if (wasDrag || !this.built) return;
      const hit = this.hitAtPointer(p);
      if (!hit) return;
      if (hit.kind === 'imam') this.cb.imam();
      else if (hit.kind === 'house') this.cb.house();
      else this.cb.building(hit.id);
    });
    this.input.on(Phaser.Input.Events.POINTER_WHEEL, (_p: Phaser.Input.Pointer, _o: unknown, dx: number, dy: number) => {
      this.following = false;
      cam().setScroll(cam().scrollX + (dx || dy) / cam().zoom, cam().scrollY);
    });
  }

  private hitAtPointer(p: Phaser.Input.Pointer) {
    const w = this.cameras.main.getWorldPoint(p.x, p.y);
    return this.hitAt(w.x, w.y);
  }

  /** Ce qui se trouve sous le doigt (coordonnées de la ville). */
  private hitAt(x: number, y: number): { kind: 'imam' } | { kind: 'house' } | { kind: 'building'; id: string } | null {
    const inside = (r: { x: number; y: number; w: number; h: number }) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    if (inside({ x: HUB_IMAM.x - 40, y: HUB_IMAM.y - 125, w: 80, h: 132 })) return { kind: 'imam' };
    if (inside({ x: HOUSE_PIN.x - 98, y: HOUSE_PIN.y - 182, w: 196, h: 182 })) return { kind: 'house' };
    for (let i = HUB_BUILDINGS.length - 1; i >= 0; i--) {
      const b = HUB_BUILDINGS[i];
      if (inside(b.hit)) return { kind: 'building', id: b.id };
    }
    return null;
  }
}
