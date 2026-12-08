import Phaser from 'phaser';
import { spriteSet, type SpriteSet } from '@/data/characters';
import floorsData from '@/data/houseFloors.json';
import { font, wave } from '@/game/core/canvasKit';
import type { FittingScene } from '@/game/core/createGame';
import { buildGrid, cellKey, findPath, isWalkable, nearestWalkable, stepFacing, type Cell, type CellRect, type Grid } from '@/game/core/grid';
import type { Facing, FloorId, HouseCallbacks, HousePosition, HouseViewState } from './types';

/**
 * La maison familiale, vue de dessus comme dans les RPG de poche : deux étages (rez-de-chaussée et
 * R+1) reliés par l'escalier, une grille de déplacement invisible (cases de 32 px), la famille dans
 * ses pièces. Le héros se déplace case par case :
 * - flèches ou ZQSD/WASD, manette (croix, stick gauche) ;
 * - souris ou doigt : on clique une case, il y va en contournant murs et meubles (A*) ;
 * - Espace / Entrée / bouton A, ou clic sur une personne : il lui parle.
 * La caméra suit le héros. La porte d'entrée ramène à la carte du monde.
 */

const ART = import.meta.glob('../../assets/house/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const art = (name: string) => ART[`../../assets/house/${name}.webp`] ?? '';

interface NpcDef {
  id?: string;
  sprite: string;
  at: number[];
  face?: string;
  line?: string;
}
interface FloorDef {
  name: string;
  walk: number[][];
  block: number[][];
  warps: Array<{ cells: number[]; to: string; at?: number[]; face?: string }>;
  spawns: Record<string, Array<number | string>>;
  npcs: NpcDef[];
}
const DATA = floorsData as unknown as { tile: number; cols: number; rows: number; floors: Record<FloorId, FloorDef> };
const T = DATA.tile;
const MAP_W = DATA.cols * T;
const MAP_H = DATA.rows * T;
/** Durée d'un pas (ms), divisée par la vitesse de marche des réglages. */
const STEP_MS = 190;
/** Hauteur affichée des personnages (pixels de la carte). */
const HERO_H = 70;
const NPC_H = 64;
/** Hauteur de carte visible à l'écran (environ 16 cases, comme une console de poche). */
const VIEW_H = 16 * T;
const VIEW_W = 14 * T;
/** Lanternes de la carte qui scintillent. */
const LAMPS: Record<FloorId, Cell[]> = {
  rdc: [
    { x: 20, y: 26 },
    { x: 27, y: 26 },
    { x: 23, y: 4 },
  ],
  r1: [{ x: 23, y: 5 }],
};

type Img = Phaser.GameObjects.Image;

interface Npc {
  def: NpcDef;
  cell: Cell;
  img: Img;
  shadow: Img;
  mark: Img;
  phase: number;
}

export class HouseScene extends Phaser.Scene implements FittingScene {
  private state: HouseViewState;
  private readonly cb: HouseCallbacks;
  private alive = true;
  private built = false;

  private floor: FloorId;
  private grid!: Grid;
  private map!: Img;
  private tint!: Phaser.GameObjects.Rectangle;
  private npcs: Npc[] = [];
  private lamps: Img[] = [];
  private marker!: Img;

  private hero!: Img;
  private heroShadow!: Img;
  private set: SpriteSet;
  private cell: Cell;
  private face: Facing;
  private moving: { from: Phaser.Math.Vector2; to: Cell; t0: number; dur: number } | null = null;
  private path: Cell[] = [];
  /** Personne à qui parler en arrivant au bout du chemin. */
  private talkAfter: Npc | null = null;
  private busy = false;

  private keys!: {
    up: Phaser.Input.Keyboard.Key[];
    down: Phaser.Input.Keyboard.Key[];
    left: Phaser.Input.Keyboard.Key[];
    right: Phaser.Input.Keyboard.Key[];
    act: Phaser.Input.Keyboard.Key[];
  };
  private padActWas = false;

  constructor(init: { state: HouseViewState; callbacks: HouseCallbacks; start: HousePosition }) {
    super({ key: 'house' });
    this.state = init.state;
    this.cb = init.callbacks;
    this.floor = init.start.floor;
    this.cell = { x: init.start.x, y: init.start.y };
    this.face = init.start.face;
    this.set = spriteSet(init.state.avatarId);
  }

  // =====================================================================
  // Interface pour l'application
  // =====================================================================

  setState(next: HouseViewState) {
    const avatarChanged = next.avatarId !== this.state.avatarId;
    this.state = next;
    if (!this.built) return;
    if (avatarChanged) {
      this.set = spriteSet(next.avatarId);
      void this.loadHero().then(() => this.drawHero());
    }
    this.refreshMarks();
  }

  fit(width: number, height: number) {
    const cam = this.cameras.main;
    cam.setSize(width, height);
    // Environ 16 cases de haut (ou 14 de large sur téléphone), sans jamais montrer plus que la carte
    cam.setZoom(Math.max(Math.min(height / VIEW_H, width / VIEW_W), height / MAP_H, width / MAP_W));
    cam.setBounds(0, 0, MAP_W, MAP_H);
  }

  /** Retour sur l'écran : l'image revient, les commandes aussi. */
  wake() {
    this.setKeyboard(true);
    if (!this.built) return;
    this.busy = false;
    const cam = this.cameras.main;
    cam.resetFX();
    if (!this.state.still) cam.fadeIn(250, 0, 0, 0);
  }

  /** Quand on quitte l'écran, le clavier est rendu à l'application (flèches, espace…). */
  setKeyboard(on: boolean) {
    const kb = this.game.input.keyboard;
    if (kb) kb.enabled = on;
  }

  // =====================================================================
  // Chargement et construction
  // =====================================================================

  create() {
    this.events.once(Phaser.Scenes.Events.DESTROY, () => (this.alive = false));
    this.cameras.main.setBackgroundColor('#2d6b35');
    this.fit(this.scale.width, this.scale.height);
    this.makeTextures();
    for (const f of ['rdc', 'r1', 'papa', 'maman', 'frere', 'soeur', 'grand-pere', 'grand-mere', 'tante']) this.load.image(`house:${f}`, art(f));
    this.queueHero();
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      if (!this.alive) return;
      this.build();
      this.built = true;
      this.loadFloor(this.floor);
      this.placeHero(this.cell, this.face);
      this.cameras.main.startFollow(this.hero, false, 0.18, 0.18, 0, HERO_H / 2);
      this.cameras.main.fadeIn(250);
      this.cb.ready();
    });
    this.load.start();
  }

  private heroFrames(): string[] {
    const s = this.set;
    const out = [s.idle, s.back, s.walk[0], s.walk[1]];
    if (s.walkDirs) for (const d of Object.values(s.walkDirs)) out.push(...d);
    return out.filter(Boolean);
  }

  private queueHero() {
    for (const u of this.heroFrames()) if (!this.textures.exists(u)) this.load.image(u, u);
  }

  private loadHero(): Promise<void> {
    return new Promise((resolve) => {
      this.queueHero();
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
    this.canvas('house:shadow', 64, 24, (c) => {
      const g = c.createRadialGradient(32, 12, 0, 32, 12, 32);
      g.addColorStop(0, 'rgba(0,0,0,0.45)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.scale(1, 0.375);
      c.beginPath();
      c.arc(32, 32, 32, 0, Math.PI * 2);
      c.fill();
    });
    this.canvas('house:glow', 128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,236,150,0.8)');
      g.addColorStop(0.5, 'rgba(255,210,90,0.3)');
      g.addColorStop(1, 'rgba(255,200,60,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    });
    const bubble = (key: string, fill: string, text: string, ink: string) =>
      this.canvas(key, 64, 72, (c) => {
        c.scale(2, 2);
        c.beginPath();
        c.arc(16, 15, 13, 0, Math.PI * 2);
        c.moveTo(11, 26);
        c.lineTo(16, 34);
        c.lineTo(21, 26);
        c.fillStyle = fill;
        c.fill();
        c.lineWidth = 2;
        c.strokeStyle = '#ffffff';
        c.beginPath();
        c.arc(16, 15, 13, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = ink;
        c.font = font(17);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(text, 16, 16);
      });
    bubble('house:quest', '#ffcf2e', '!', '#5a3500');
    bubble('house:done', '#2f9a4a', '✓', '#ffffff');
    // Case visée au clic
    this.canvas('house:target', 64, 64, (c) => {
      c.strokeStyle = 'rgba(255,255,255,0.9)';
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(4, 4, 56, 56, 10);
      c.stroke();
    });
  }

  private build() {
    this.map = this.add.image(0, 0, 'house:rdc').setOrigin(0, 0).setDepth(0);
    this.heroShadow = this.add.image(0, 0, 'house:shadow').setDepth(1);
    this.hero = this.add.image(0, 0, this.set.idle).setOrigin(0.5, 1);
    this.marker = this.add.image(0, 0, 'house:target').setDisplaySize(T, T).setDepth(1).setVisible(false);
    this.tint = this.add.rectangle(0, 0, MAP_W, MAP_H, 0x000000, 0).setOrigin(0, 0).setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(5000);
    this.drawHero();
    this.setupInput();
  }

  // =====================================================================
  // Étages
  // =====================================================================

  private loadFloor(id: FloorId) {
    this.floor = id;
    const def = DATA.floors[id];
    this.map.setTexture(`house:${id}`).setDisplaySize(MAP_W, MAP_H);
    this.grid = buildGrid(DATA.cols, DATA.rows, def.walk as CellRect[], def.block as CellRect[]);
    for (const n of this.npcs) {
      n.img.destroy();
      n.shadow.destroy();
      n.mark.destroy();
    }
    this.npcs = def.npcs.map((d, i) => {
      const cell = { x: d.at[0], y: d.at[1] };
      const img = this.add.image(0, 0, `house:${d.sprite}`).setOrigin(0.5, 1);
      const h = NPC_H;
      img.setDisplaySize((h * img.frame.width) / img.frame.height, h);
      img.setPosition(cell.x * T + T / 2, cell.y * T + T - 2).setDepth(10 + cell.y);
      img.setFlipX(d.face === 'left');
      const shadow = this.add.image(cell.x * T + T / 2, cell.y * T + T - 3, 'house:shadow').setDisplaySize(40, 14).setDepth(9 + cell.y);
      const mark = this.add.image(cell.x * T + T / 2, cell.y * T + T - h - 6, 'house:quest').setDisplaySize(28, 31).setDepth(4000);
      return { def: d, cell, img, shadow, mark, phase: i * 0.7 };
    });
    for (const l of this.lamps) l.destroy();
    this.lamps = LAMPS[id].map((c) =>
      this.add.image(c.x * T + T / 2, c.y * T + T / 2, 'house:glow').setDisplaySize(T * 3, T * 3).setBlendMode(Phaser.BlendModes.SCREEN).setDepth(3000),
    );
    this.refreshMarks();
  }

  /** « ! » au-dessus des personnes qui attendent, ✓ pour les rencontres réussies. */
  private refreshMarks() {
    for (const n of this.npcs) {
      if (!n.def.id) {
        n.mark.setVisible(false);
        continue;
      }
      const done = this.state.cleared.includes(n.def.id);
      n.mark.setTexture(done ? 'house:done' : 'house:quest').setVisible(true);
    }
  }

  /** Changer d'étage (ou entrer) : fondu, nouvelle carte, héros au point d'arrivée. */
  private goFloor(to: FloorId, from: string, fade = true) {
    const swap = () => {
      this.loadFloor(to);
      const sp = DATA.floors[to].spawns[from] ?? Object.values(DATA.floors[to].spawns)[0];
      this.placeHero({ x: Number(sp[0]), y: Number(sp[1]) }, String(sp[2] ?? 'down') as Facing);
      this.cameras.main.centerOn(this.hero.x, this.hero.y - HERO_H / 2);
      this.report();
      if (fade && !this.state.still) this.cameras.main.fadeIn(220, 0, 0, 0);
      this.busy = false;
    };
    this.path = [];
    this.talkAfter = null;
    this.moving = null;
    this.marker.setVisible(false);
    if (!fade || this.state.still) return swap();
    this.busy = true;
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, swap);
    this.cameras.main.fadeOut(200, 0, 0, 0);
  }

  // =====================================================================
  // Héros
  // =====================================================================

  private occupied(): Set<number> {
    return new Set(this.npcs.map((n) => cellKey(n.cell, DATA.cols)));
  }

  private placeHero(c: Cell, face: Facing) {
    this.cell = { ...c };
    this.face = face;
    this.hero.setPosition(c.x * T + T / 2, c.y * T + T - 2);
    this.drawHero();
  }

  private report() {
    this.cb.moved({ floor: this.floor, x: this.cell.x, y: this.cell.y, face: this.face });
  }

  /** Image du héros selon la direction et le pas. */
  private drawHero(step = -1) {
    const s = this.set;
    let url = s.idle;
    let flip = false;
    if (s.walkDirs) {
      const frames = s.walkDirs[this.face];
      url = step >= 0 ? frames[step % frames.length] : this.face === 'down' ? s.idle : frames[0];
    } else {
      url = this.face === 'up' ? s.back : step >= 0 ? s.walk[step % 2] : s.idle;
      flip = this.face === 'left' ? s.turnedFaces === 1 : this.face === 'right' ? s.turnedFaces === -1 : false;
    }
    if (this.textures.exists(url) && this.hero.texture.key !== url) this.hero.setTexture(url);
    const h = HERO_H;
    this.hero.setDisplaySize((h * this.hero.frame.width) / this.hero.frame.height, h).setFlipX(flip);
  }

  /** Démarre un pas vers la case voisine dans la direction `dir` ; sinon se tourne seulement. */
  private tryStep(dir: Facing): boolean {
    this.face = dir;
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    const next = { x: this.cell.x + d[0], y: this.cell.y + d[1] };
    if (!isWalkable(this.grid, next, this.occupied())) {
      this.drawHero();
      return false;
    }
    const dur = STEP_MS / (this.state.walkFactor || 1);
    this.moving = { from: new Phaser.Math.Vector2(this.hero.x, this.hero.y), to: next, t0: this.time.now, dur };
    return true;
  }

  /** Fin d'un pas : escalier, porte d'entrée, chemin suivant ou personne à qui parler. */
  private arrive() {
    const def = DATA.floors[this.floor];
    for (const w of def.warps) {
      const [x0, y0, x1, y1] = w.cells;
      if (this.cell.x < x0 || this.cell.x > x1 || this.cell.y < y0 || this.cell.y > y1) continue;
      this.path = [];
      this.talkAfter = null;
      if (w.to === 'monde') {
        this.busy = true;
        const leave = () => {
          this.busy = false;
          // Au retour, on réapparaît devant la porte, côté intérieur
          this.placeHero({ x: Number(def.spawns.monde[0]), y: Number(def.spawns.monde[1]) }, 'up');
          this.report();
          this.cb.exit();
        };
        if (this.state.still) leave();
        else {
          this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, leave);
          this.cameras.main.fadeOut(220, 0, 0, 0);
        }
      } else this.goFloor(w.to as FloorId, this.floor);
      return;
    }
    if (!this.path.length && this.talkAfter) {
      const n = this.talkAfter;
      this.talkAfter = null;
      this.face = stepFacing(this.cell, n.cell);
      this.drawHero();
      this.talkTo(n);
    }
  }

  private talkTo(n: Npc) {
    this.marker.setVisible(false);
    // La personne se tourne vers le héros
    n.img.setFlipX(this.cell.x < n.cell.x);
    if (n.def.id) this.cb.talk(n.def.id, n.def.sprite);
    else if (n.def.line) this.cb.say(n.def.line, n.def.sprite);
  }

  /** Parler à la personne en face. */
  private interact() {
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[this.face];
    const front = { x: this.cell.x + d[0], y: this.cell.y + d[1] };
    const n = this.npcs.find((p) => p.cell.x === front.x && p.cell.y === front.y);
    if (n) this.talkTo(n);
  }

  // =====================================================================
  // Commandes : clavier, manette, souris / doigt
  // =====================================================================

  private setupInput() {
    const kb = this.input.keyboard;
    if (kb) {
      const K = Phaser.Input.Keyboard.KeyCodes;
      const k = (...codes: number[]) => codes.map((c) => kb.addKey(c, true, true));
      this.keys = {
        up: k(K.UP, K.W, K.Z),
        down: k(K.DOWN, K.S),
        left: k(K.LEFT, K.A, K.Q),
        right: k(K.RIGHT, K.D),
        act: k(K.SPACE, K.ENTER, K.E),
      };
      for (const key of this.keys.act) key.on('down', () => this.canAct() && this.interact());
    }
    this.input.on(Phaser.Input.Events.POINTER_UP, (p: Phaser.Input.Pointer) => {
      if (!this.canAct()) return;
      const w = this.cameras.main.getWorldPoint(p.x, p.y);
      this.clickTo({ x: Math.floor(w.x / T), y: Math.floor(w.y / T) }, w);
    });
  }

  private canAct() {
    return this.built && !this.busy && !this.state.frozen;
  }

  /** Clic : aller à la case (ou la plus proche accessible), ou rejoindre une personne pour lui parler. */
  private clickTo(target: Cell, world: Phaser.Math.Vector2) {
    const occ = this.occupied();
    // Une personne touchée (son image dépasse sa case vers le haut)
    const n = this.npcs.find((p) => Math.abs(world.x - p.img.x) < 22 && world.y <= p.img.y && world.y >= p.img.y - NPC_H - 4);
    if (n) {
      const adj = [
        { x: n.cell.x, y: n.cell.y + 1 },
        { x: n.cell.x - 1, y: n.cell.y },
        { x: n.cell.x + 1, y: n.cell.y },
        { x: n.cell.x, y: n.cell.y - 1 },
      ].filter((c) => isWalkable(this.grid, c, occ) || (c.x === this.cell.x && c.y === this.cell.y));
      let best: Cell[] | null = null;
      for (const c of adj) {
        const p = c.x === this.cell.x && c.y === this.cell.y ? [] : findPath(this.grid, this.cell, c, occ);
        if ((p.length || (c.x === this.cell.x && c.y === this.cell.y)) && (!best || p.length < best.length)) best = p;
      }
      if (best) {
        this.path = best;
        this.talkAfter = n;
        if (!best.length && !this.moving) this.arrive();
      }
      return;
    }
    const goal = nearestWalkable(this.grid, target, occ);
    if (!goal) return;
    this.path = findPath(this.grid, this.moving ? this.moving.to : this.cell, goal, occ);
    this.talkAfter = null;
    if (this.path.length) this.marker.setVisible(true).setPosition(goal.x * T + T / 2, goal.y * T + T / 2);
  }

  /** Direction demandée au clavier ou à la manette (null : aucune). */
  private heldDirection(): Facing | null {
    const down = (list?: Phaser.Input.Keyboard.Key[]) => !!list?.some((k) => k.isDown);
    if (this.keys) {
      if (down(this.keys.up)) return 'up';
      if (down(this.keys.down)) return 'down';
      if (down(this.keys.left)) return 'left';
      if (down(this.keys.right)) return 'right';
    }
    const pad = this.input.gamepad?.pad1;
    if (pad) {
      const ax = pad.leftStick.x;
      const ay = pad.leftStick.y;
      if (pad.up || ay < -0.5) return 'up';
      if (pad.down || ay > 0.5) return 'down';
      if (pad.left || ax < -0.5) return 'left';
      if (pad.right || ax > 0.5) return 'right';
    }
    return null;
  }

  // =====================================================================
  // Boucle
  // =====================================================================

  update(time: number) {
    if (!this.built) return;
    const t = time / 1000;
    const still = this.state.still;

    this.tint.setFillStyle(Phaser.Display.Color.HexStringToColor(this.state.tint.color || '#000000').color, this.state.tint.opacity || 0);

    // Bouton A de la manette (front montant)
    const pad = this.input.gamepad?.pad1;
    const padAct = !!pad && (pad.A || pad.isButtonDown(0));
    if (padAct && !this.padActWas && this.canAct() && !this.moving) this.interact();
    this.padActWas = padAct;

    // Pas en cours
    if (this.moving) {
      const m = this.moving;
      const k = Math.min(1, (time - m.t0) / m.dur);
      const tx = m.to.x * T + T / 2;
      const ty = m.to.y * T + T - 2;
      this.hero.setPosition(m.from.x + (tx - m.from.x) * k, m.from.y + (ty - m.from.y) * k);
      this.drawHero(Math.floor(k * 4) + (m.to.x + m.to.y) * 2);
      if (k >= 1) {
        this.cell = { ...m.to };
        this.moving = null;
        this.report();
        this.arrive();
      }
    }

    // Nouveau pas : clavier / manette d'abord (annule le chemin du clic), sinon chemin
    if (!this.moving && this.canAct()) {
      const dir = this.heldDirection();
      if (dir) {
        this.path = [];
        this.talkAfter = null;
        this.marker.setVisible(false);
        this.tryStep(dir);
      } else if (this.path.length) {
        const next = this.path[0];
        const dirP = stepFacing(this.cell, next);
        if (this.tryStep(dirP)) this.path.shift();
        else {
          // Chemin bloqué (une personne s'est mise devant) : on s'arrête
          this.path = [];
          this.talkAfter = null;
        }
        if (!this.path.length && !this.talkAfter) this.marker.setVisible(false);
      } else if (!this.moving) this.drawHero();
    }

    // Profondeur (vue de dessus en trois quarts) et ombre douce
    this.hero.setDepth(10 + this.hero.y / T);
    this.heroShadow.setPosition(this.hero.x, this.hero.y - 3).setDisplaySize(42, 15).setDepth(9 + this.hero.y / T);

    // La famille respire, les bulles flottent, les lanternes scintillent
    for (const n of this.npcs) {
      const b = still ? 0 : wave(t, 2.4, n.phase) * 0.03;
      const w = (NPC_H * n.img.frame.width) / n.img.frame.height;
      n.img.setDisplaySize(w * (1 + b * 0.5), NPC_H * (1 - b * 0.5));
      n.mark.setY(n.cell.y * T + T - NPC_H - 8 - (still ? 0 : Math.abs(Math.sin(t * 3 + n.phase)) * 5));
    }
    this.lamps.forEach((l, i) => l.setAlpha(still ? 0.7 : 0.55 + 0.3 * wave(t, 2.6, i * 0.8)));
    if (this.marker.visible) this.marker.setAlpha(still ? 0.9 : 0.5 + 0.4 * wave(t, 0.8));
  }
}
