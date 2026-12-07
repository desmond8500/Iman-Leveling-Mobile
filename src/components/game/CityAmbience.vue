<template>
  <!-- Couche arrière : arbres et drapeaux qui ondulent dans le vent (sous les personnages) -->
  <g v-if="layer === 'back'" class="amb back" aria-hidden="true">
    <defs>
      <clipPath v-for="(t, i) in CROWNS" :id="`amb-crown-${i}`" :key="`c${i}`">
        <ellipse :cx="t.x" :cy="t.y" :rx="t.rx" :ry="t.ry" />
      </clipPath>
      <clipPath v-for="(f, i) in FLAGS" :id="`amb-flag-${i}`" :key="`f${i}`">
        <rect :x="f.x" :y="f.y" :width="f.w" :height="f.h" rx="3" />
      </clipPath>
    </defs>
    <g
      v-for="(t, i) in CROWNS"
      :key="`sway${i}`"
      class="sway"
      :style="{ transformOrigin: `${t.x}px ${t.y + t.ry}px`, animationDelay: `${-i * 0.7}s`, animationDuration: `${3.2 + (i % 4) * 0.5}s` }"
    >
      <image :href="background" :width="HUB_W" :height="HUB_H" :clip-path="`url(#amb-crown-${i})`" />
    </g>
    <!-- Fontaine animée (planche « assets animés ») posée sur celle du décor -->
    <g class="fountain-anim" :class="{ night: lit }">
      <image
        v-for="(f, i) in FOUNTAIN"
        :key="`fo${i}`"
        class="cyc8"
        :style="{ animationDelay: `${-i * 0.125}s` }"
        :href="art(`fontaine-${i}`)"
        :x="FOUNTAIN_X - (f[0] * FK) / 2"
        :y="FOUNTAIN_Y - f[1] * FK"
        :width="f[0] * FK"
        :height="f[1] * FK"
      />
      <image
        v-for="(r, i) in RIPPLES"
        :key="`ri${i}`"
        class="ripple"
        :style="{ transformOrigin: `${r.x}px ${r.y}px`, animationDelay: `${-i * 0.9}s` }"
        :href="art(`remous-${i}`)"
        :x="r.x - 30"
        :y="r.y - 11"
        width="60"
        height="22"
      />
    </g>

    <!-- Circulation sur la route du bas (moins de véhicules la nuit) -->
    <g
      v-for="v in traffic"
      :key="v.id"
      class="vehicle"
      :class="v.dir"
      :style="{ animationDuration: `${v.speed}s`, animationDelay: `${v.delay}s` }"
    >
      <g :transform="v.dir === 'right' ? `translate(${v.w} 0) scale(-1 1)` : undefined">
        <ellipse :cx="v.w / 2" :cy="v.lane" :rx="v.w * 0.48" ry="6" class="v-shadow" />
        <ellipse v-if="lit" :cx="-40" :cy="v.lane - v.h * 0.35" rx="70" ry="16" class="beam" />
        <image
          v-for="i in 6"
          :key="i"
          class="cyc6"
          :style="{ animationDelay: `${-(i - 1) * 0.08}s` }"
          :href="art(`${v.kind}-${i - 1}`)"
          x="0"
          :y="v.lane - v.h"
          :width="v.w"
          :height="v.h"
        />
      </g>
    </g>

    <!-- Pigeons sur la place, le jour -->
    <template v-if="!night">
      <image
        v-for="p in PIGEONS"
        :key="p.id"
        class="peck"
        :style="{ transformOrigin: `${p.x}px ${p.y}px`, animationDelay: `${p.delay}s` }"
        :href="art(p.img)"
        :x="p.x - p.w / 2"
        :y="p.y - p.h"
        :width="p.w"
        :height="p.h"
      />
    </template>

    <!-- Vie du parc : scènes, jeux sur place et promeneurs, selon la fréquentation -->
    <image
      v-for="s in parkScenes"
      :key="s.id"
      :href="art(s.img)"
      :x="s.x - s.w / 2"
      :y="s.y - s.h"
      :width="s.w"
      :height="s.h"
    />
    <g v-for="l in parkLoops" :key="l.id">
      <ellipse :cx="l.x" :cy="l.y - 2" :rx="l.w * 0.3" ry="5" class="v-shadow" />
      <image
        v-for="i in 6"
        :key="i"
        class="cyc6"
        :style="{ animationDuration: `${l.cycle}s`, animationDelay: `${-((i - 1) * l.cycle) / 6}s` }"
        :href="art(`${l.frames}-${i - 1}`)"
        :x="l.x - l.w / 2"
        :y="l.y - l.h"
        :width="l.w"
        :height="l.h"
      />
    </g>
    <g
      v-for="w in parkWalkers"
      :key="w.id"
      class="stroll"
      :style="{ '--from': `${w.from}px`, '--to': `${w.to}px`, animationDuration: `${w.dur}s`, animationDelay: `${w.delay}s` }"
    >
      <ellipse :cx="0" :cy="w.y - 2" :rx="w.w * 0.3" ry="5" class="v-shadow" />
      <image
        v-for="i in w.n"
        :key="i"
        :class="w.n === 4 ? 'cyc4' : 'cyc6'"
        :style="{ animationDuration: `${w.cycle}s`, animationDelay: `${-((i - 1) * w.cycle) / w.n}s` }"
        :href="art(`${w.frames}-${i - 1}`)"
        :x="-w.w / 2"
        :y="w.y - w.h"
        :width="w.w"
        :height="w.h"
      />
    </g>

    <g
      v-for="(f, i) in FLAGS"
      :key="`flag${i}`"
      class="flag"
      :style="{ transformOrigin: `${f.x}px ${f.y}px`, animationDelay: `${-i * 0.45}s` }"
    >
      <image :href="background" :width="HUB_W" :height="HUB_H" :clip-path="`url(#amb-flag-${i})`" />
    </g>
  </g>

  <!-- Couche avant : étoiles, lune, lampadaires, fontaine (par-dessus la ville) -->
  <g v-else class="amb front" aria-hidden="true">
    <defs>
      <radialGradient id="amb-lamp">
        <stop offset="0" stop-color="#fff1b8" stop-opacity="0.9" />
        <stop offset="0.4" stop-color="#ffc864" stop-opacity="0.35" />
        <stop offset="1" stop-color="#ffb040" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="amb-moon">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.55" />
        <stop offset="1" stop-color="#c9dcff" stop-opacity="0" />
      </radialGradient>
    </defs>

    <template v-if="night">
      <circle cx="1302" cy="38" r="46" fill="url(#amb-moon)" class="moon" />
      <g v-for="(s, i) in STARS" :key="`s${i}`" :transform="`translate(${s.x} ${s.y}) scale(${s.s})`">
        <path class="star" :style="{ animationDelay: `${-s.d}s`, animationDuration: `${2 + (i % 5) * 0.6}s` }" d="M0 -6 L1.4 -1.4 L6 0 L1.4 1.4 L0 6 L-1.4 1.4 L-6 0 L-1.4 -1.4 Z" />
      </g>
      <image class="shooting" :href="art('etoile-filante')" x="0" y="0" width="110" height="52" />
    </template>

    <!-- Oiseaux qui traversent le ciel (pas la nuit) -->
    <template v-if="!night">
      <g
        v-for="b in BIRDS"
        :key="b.id"
        class="fly"
        :class="b.dir"
        :style="{ animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s` }"
      >
        <g :transform="b.dir === 'left' ? `translate(${b.w} 0) scale(-1 1)` : undefined">
          <image
            v-for="i in 6"
            :key="i"
            class="cyc6"
            :style="{ animationDuration: `${b.cycle}s`, animationDelay: `${-((i - 1) * b.cycle) / 6}s` }"
            :href="art(`${b.frames}-${i - 1}`)"
            x="0"
            :y="b.y"
            :width="b.w"
            :height="b.h"
          />
        </g>
      </g>
    </template>

    <g v-if="lit" class="lamps">
      <circle v-for="(l, i) in LAMPS" :key="`l${i}`" :cx="l.x" :cy="l.y" r="34" fill="url(#amb-lamp)" class="lamp" :style="{ animationDelay: `${-i * 0.37}s` }" />
      <ellipse cx="838" cy="285" rx="46" ry="60" fill="url(#amb-lamp)" class="door" />
    </g>

  </g>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { HUB_H, HUB_W } from '@/data/hub';

/**
 * Ambiance animée de la Ville Lumière, posée sur le fond (coordonnées de l'image 1672 × 941).
 * Tout s'arrête quand les animations du jeu sont coupées ou que l'appareil les réduit.
 */
const props = defineProps<{
  layer: 'back' | 'front';
  background: string;
  night: boolean;
  lit: boolean;
  /** Fréquentation du parc à cette heure. */
  park?: 'empty' | 'few' | 'full';
}>();

const ART = import.meta.glob('../../assets/anim/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const art = (name: string) => ART[`../../assets/anim/${name}.webp`] ?? '';

/** Fontaine : 8 images (taille en pixels de la planche ×2), posées pieds au bas du bassin du décor. */
const FOUNTAIN: Array<[number, number]> = [
  [232, 150],
  [228, 152],
  [222, 162],
  [222, 166],
  [220, 184],
  [220, 184],
  [222, 184],
  [222, 184],
];
const FK = 1.08;
const FOUNTAIN_X = 838;
const FOUNTAIN_Y = 524;
const RIPPLES = [
  { x: 790, y: 492 },
  { x: 886, y: 496 },
  { x: 838, y: 508 },
];

/** Véhicules de la route du bas : voie du haut vers la droite, voie du bas vers la gauche. */
const VEHICLES = [
  { id: 'taxi', kind: 'taxi', w: 150, h: 74, dir: 'right', lane: 906, speed: 13, delay: 0, night: true },
  { id: 'bus', kind: 'bus', w: 240, h: 108, dir: 'left', lane: 940, speed: 17, delay: -6, night: false },
  { id: 'voiture', kind: 'voiture', w: 150, h: 63, dir: 'left', lane: 940, speed: 12, delay: -11, night: true },
  { id: 'camion', kind: 'camion', w: 175, h: 104, dir: 'right', lane: 906, speed: 15, delay: -8, night: false },
] as const;
/** Oiseaux : colombes et oiseau bleu volent vers la droite (retournés pour aller à gauche), nuée au loin. */
const BIRDS = [
  { id: 'colombe1', frames: 'colombe', w: 72, h: 36, y: 150, dir: 'right', dur: 16, delay: -3, cycle: 0.6 },
  { id: 'colombe2', frames: 'colombe', w: 60, h: 30, y: 205, dir: 'right', dur: 19, delay: -11, cycle: 0.66 },
  { id: 'oiseau', frames: 'oiseau', w: 54, h: 21, y: 280, dir: 'left', dur: 13, delay: -6, cycle: 0.42 },
  { id: 'nuee', frames: 'nuee', w: 90, h: 40, y: 60, dir: 'left', dur: 30, delay: -14, cycle: 0.9 },
] as const;
const PIGEONS = [
  { id: 'p1', img: 'pigeon-0', x: 700, y: 572, w: 42, h: 37, delay: 0 },
  { id: 'p2', img: 'pigeon-1', x: 742, y: 586, w: 42, h: 37, delay: -1.3 },
  { id: 'p3', img: 'colombe-sol', x: 990, y: 575, w: 40, h: 42, delay: -0.7 },
];

/** Parc : jeux sur place (boucles), promeneurs, scènes ; d'abord pour « peu de monde », le reste quand il est plein. */
const LOOPS = [
  { id: 'ballon', frames: 'enfant-ballon', x: 1185, y: 805, w: 72, h: 76, cycle: 0.9, min: 'few' },
  { id: 'corde', frames: 'enfant-corde', x: 1445, y: 805, w: 67, h: 86, cycle: 0.8, min: 'full' },
] as const;
const WALKERS = [
  { id: 'pere', frames: 'pere', n: 6, y: 872, w: 54, h: 106, from: 990, to: 1700, dur: 24, delay: -4, cycle: 0.8, min: 'few' },
  { id: 'mere', frames: 'mere', n: 6, y: 872, w: 50, h: 106, from: 935, to: 1645, dur: 24, delay: -4, cycle: 0.8, min: 'few' },
  // La fille de la maison suit ses parents (marche en 4 images)
  { id: 'fille', frames: 'fille', n: 4, y: 874, w: 42, h: 88, from: 880, to: 1590, dur: 24, delay: -4, cycle: 0.7, min: 'few' },
  { id: 'court', frames: 'enfant-court', n: 6, y: 858, w: 64, h: 76, from: 1110, to: 1620, dur: 7, delay: -2, cycle: 0.45, min: 'full' },
  { id: 'marche', frames: 'enfant-marche', n: 6, y: 640, w: 60, h: 76, from: 560, to: 1120, dur: 20, delay: -9, cycle: 0.8, min: 'few' },
] as const;
const SCENES = [
  { id: 'banc', img: 'scene-banc', x: 1228, y: 748, w: 134, h: 97, min: 'full' },
  { id: 'parler', img: 'scene-parler', x: 1555, y: 845, w: 105, h: 97, min: 'full' },
  { id: 'jouer', img: 'scene-jouer', x: 1330, y: 850, w: 118, h: 95, min: 'full' },
] as const;
const visible = (min: 'few' | 'full') => (props.park === 'full' ? true : props.park === 'few' ? min === 'few' : false);
const parkLoops = computed(() => LOOPS.filter((l) => visible(l.min)));
const parkWalkers = computed(() => WALKERS.filter((w) => visible(w.min)));
const parkScenes = computed(() => SCENES.filter((s) => visible(s.min)));

/** La nuit, seules les voitures roulent (phares allumés). */
const traffic = computed(() => VEHICLES.filter((v) => !props.night || v.night));

/** Cimes d'arbres et palmiers qui se balancent (ellipse de la cime ; le pied est en bas). */
const CROWNS = [
  { x: 60, y: 175, rx: 70, ry: 55 },
  { x: 120, y: 295, rx: 55, ry: 45 },
  { x: 1595, y: 160, rx: 65, ry: 50 },
  { x: 1585, y: 300, rx: 70, ry: 52 },
  { x: 620, y: 250, rx: 48, ry: 40 },
  { x: 1052, y: 245, rx: 48, ry: 40 },
  { x: 615, y: 360, rx: 42, ry: 34 },
  { x: 1060, y: 372, rx: 38, ry: 32 },
  { x: 512, y: 585, rx: 42, ry: 38 },
  { x: 512, y: 680, rx: 40, ry: 32 },
  { x: 1150, y: 585, rx: 42, ry: 36 },
  { x: 1348, y: 575, rx: 45, ry: 38 },
  { x: 1245, y: 650, rx: 42, ry: 32 },
  { x: 60, y: 760, rx: 65, ry: 55 },
  { x: 1600, y: 760, rx: 62, ry: 60 },
];
/** Bannières vertes au croissant, accrochées en haut à leur mât. */
const FLAGS = [
  { x: 36, y: 474, w: 33, h: 88 },
  { x: 211, y: 400, w: 30, h: 66 },
  { x: 594, y: 470, w: 35, h: 96 },
  { x: 1049, y: 470, w: 35, h: 96 },
  { x: 1474, y: 694, w: 36, h: 98 },
  { x: 677, y: 730, w: 26, h: 50 },
  { x: 966, y: 730, w: 27, h: 52 },
];
/** Têtes des lampadaires (allumés au crépuscule et la nuit). */
const LAMPS = [
  { x: 60, y: 462 },
  { x: 222, y: 378 },
  { x: 195, y: 270 },
  { x: 586, y: 435 },
  { x: 662, y: 352 },
  { x: 755, y: 330 },
  { x: 912, y: 330 },
  { x: 1020, y: 365 },
  { x: 1075, y: 305 },
  { x: 1088, y: 435 },
  { x: 1550, y: 378 },
  { x: 428, y: 578 },
  { x: 1228, y: 578 },
  { x: 510, y: 693 },
  { x: 700, y: 682 },
  { x: 963, y: 682 },
  { x: 1166, y: 660 },
  { x: 1468, y: 665 },
];
/** Étoiles du ciel de nuit (au-dessus des immeubles). */
const STARS = Array.from({ length: 26 }, (_, i) => {
  const x = (i * 137 + 41) % 1640;
  const y = 8 + ((i * 53) % 58);
  return { x: x + 16, y, s: 0.6 + ((i * 7) % 5) * 0.18, d: (i * 0.41) % 3 };
});
</script>

<style scoped>
.amb {
  pointer-events: none;
}
.amb g,
.amb circle,
.amb path,
.amb ellipse {
  transform-box: view-box;
}
.sway {
  animation: sway 3.6s ease-in-out infinite alternate;
}
.flag {
  animation: wave 1.8s ease-in-out infinite alternate;
}
.star {
  fill: #fff8d6;
  transform-box: fill-box;
  transform-origin: center;
  animation: twinkle 2.4s ease-in-out infinite;
}
.moon {
  animation: glow 5s ease-in-out infinite alternate;
}
.shooting {
  opacity: 0;
  animation: shoot 11s linear infinite;
}
/* Images en boucle : chacune visible 1/8 (fontaine) ou 1/6 (roues) du cycle */
.cyc8 {
  opacity: 0;
  animation: cyc8 1s steps(1) infinite;
}
.cyc6 {
  opacity: 0;
  animation: cyc6 0.48s steps(1) infinite;
}
@keyframes cyc8 {
  0% {
    opacity: 1;
  }
  12.5% {
    opacity: 0;
  }
}
.cyc4 {
  opacity: 0;
  animation: cyc4 0.7s steps(1, end) infinite;
}
@keyframes cyc4 {
  0% {
    opacity: 1;
  }
  25% {
    opacity: 0;
  }
}
@keyframes cyc6 {
  0% {
    opacity: 1;
  }
  16.6% {
    opacity: 0;
  }
}
.fountain-anim.night .cyc8 {
  filter: brightness(0.85) saturate(1.15);
}
.ripple {
  mix-blend-mode: screen;
  opacity: 0;
  animation: ripple 2.7s ease-out infinite;
}
@keyframes ripple {
  0% {
    opacity: 0.9;
    transform: scale(0.4);
  }
  100% {
    opacity: 0;
    transform: scale(1.5);
  }
}
.vehicle {
  animation-name: drive-right;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
.vehicle.left {
  animation-name: drive-left;
}
@keyframes drive-right {
  from {
    transform: translateX(-320px);
  }
  to {
    transform: translateX(1990px);
  }
}
@keyframes drive-left {
  from {
    transform: translateX(1990px);
  }
  to {
    transform: translateX(-320px);
  }
}
.fly {
  animation-name: drive-right;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
.fly.left {
  animation-name: drive-left;
}
.stroll {
  animation-name: stroll;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
@keyframes stroll {
  0% {
    opacity: 0;
    transform: translateX(var(--from));
  }
  6%,
  94% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translateX(var(--to));
  }
}
.peck {
  animation: peck 2.2s ease-in-out infinite;
}
@keyframes peck {
  0%,
  60%,
  100% {
    transform: rotate(0);
  }
  70% {
    transform: rotate(14deg);
  }
  80% {
    transform: rotate(0);
  }
  88% {
    transform: rotate(10deg);
  }
}
.v-shadow {
  fill: rgba(0, 0, 0, 0.3);
}
.beam {
  fill: #ffe9a0;
  opacity: 0.45;
  mix-blend-mode: screen;
}
.lamps {
  mix-blend-mode: screen;
}
.lamp {
  animation: flicker 3.2s ease-in-out infinite;
}
.door {
  animation: glow 4s ease-in-out infinite alternate;
}

@keyframes sway {
  from {
    transform: rotate(-0.8deg);
  }
  to {
    transform: rotate(0.8deg);
  }
}
@keyframes wave {
  from {
    transform: skewY(-3deg) scaleX(0.97);
  }
  to {
    transform: skewY(2.5deg) scaleX(1);
  }
}
@keyframes twinkle {
  0%,
  100% {
    opacity: 0.25;
    transform: scale(0.6);
  }
  50% {
    opacity: 1;
    transform: scale(1);
  }
}
@keyframes glow {
  from {
    opacity: 0.55;
  }
  to {
    opacity: 1;
  }
}
@keyframes flicker {
  0%,
  100% {
    opacity: 0.85;
  }
  40% {
    opacity: 1;
  }
  55% {
    opacity: 0.7;
  }
  70% {
    opacity: 0.95;
  }
}
@keyframes sparkle {
  0%,
  100% {
    opacity: 0;
    transform: scale(0.4) translateY(4px);
  }
  50% {
    opacity: 0.9;
    transform: scale(1) translateY(-4px);
  }
}
@keyframes shoot {
  0%,
  88% {
    opacity: 0;
    transform: translate(1480px, 0);
  }
  90% {
    opacity: 1;
  }
  96% {
    opacity: 0;
    transform: translate(1080px, 150px);
  }
  100% {
    opacity: 0;
    transform: translate(1080px, 150px);
  }
}
/* Animations coupées : décor immobile (une seule image de fontaine), pas de circulation */
:global(html.game-still) .amb * {
  animation: none !important;
}
:global(html.game-still) .shooting,
:global(html.game-still) .vehicle,
:global(html.game-still) .fly,
:global(html.game-still) .stroll,
:global(html.game-still) .ripple {
  display: none;
}
:global(html.game-still) .cyc4:first-of-type,
:global(html.game-still) .cyc6:first-of-type {
  opacity: 1;
}
:global(html.game-still) .cyc8:first-child {
  opacity: 1;
}
@media (prefers-reduced-motion: reduce) {
  .amb * {
    animation: none !important;
  }
  .shooting,
  .vehicle,
  .fly,
  .stroll,
  .ripple {
    display: none;
  }
  .cyc4:first-of-type,
  .cyc6:first-of-type {
    opacity: 1;
  }
  .cyc8:first-child {
    opacity: 1;
  }
}
</style>
