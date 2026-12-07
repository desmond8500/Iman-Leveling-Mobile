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
      <radialGradient id="amb-water">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0.95" />
        <stop offset="1" stop-color="#bfefff" stop-opacity="0" />
      </radialGradient>
    </defs>

    <template v-if="night">
      <circle cx="1302" cy="38" r="46" fill="url(#amb-moon)" class="moon" />
      <g v-for="(s, i) in STARS" :key="`s${i}`" :transform="`translate(${s.x} ${s.y}) scale(${s.s})`">
        <path class="star" :style="{ animationDelay: `${-s.d}s`, animationDuration: `${2 + (i % 5) * 0.6}s` }" d="M0 -6 L1.4 -1.4 L6 0 L1.4 1.4 L0 6 L-1.4 1.4 L-6 0 L-1.4 -1.4 Z" />
      </g>
      <path class="shooting" d="M0 0 L-90 30" />
    </template>

    <g v-if="lit" class="lamps">
      <circle v-for="(l, i) in LAMPS" :key="`l${i}`" :cx="l.x" :cy="l.y" r="34" fill="url(#amb-lamp)" class="lamp" :style="{ animationDelay: `${-i * 0.37}s` }" />
      <ellipse cx="838" cy="285" rx="46" ry="60" fill="url(#amb-lamp)" class="door" />
    </g>

    <!-- Fontaine : éclats d'eau qui scintillent -->
    <g class="fountain">
      <circle v-for="(w, i) in WATER" :key="`w${i}`" :cx="w.x" :cy="w.y" :r="w.r" fill="url(#amb-water)" class="drop" :style="{ animationDelay: `${-i * 0.23}s` }" />
    </g>
  </g>
</template>

<script setup lang="ts">
import { HUB_H, HUB_W } from '@/data/hub';

/**
 * Ambiance animée de la Ville Lumière, posée sur le fond (coordonnées de l'image 1672 × 941).
 * Tout s'arrête quand les animations du jeu sont coupées ou que l'appareil les réduit.
 */
defineProps<{ layer: 'back' | 'front'; background: string; night: boolean; lit: boolean }>();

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
/** Éclats d'eau de la fontaine. */
const WATER = [
  { x: 838, y: 400, r: 7 },
  { x: 812, y: 425, r: 5 },
  { x: 866, y: 425, r: 5 },
  { x: 790, y: 455, r: 4 },
  { x: 888, y: 455, r: 4 },
  { x: 838, y: 470, r: 6 },
  { x: 760, y: 478, r: 4 },
  { x: 916, y: 478, r: 4 },
];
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
  stroke: #ffffff;
  stroke-width: 3;
  stroke-linecap: round;
  stroke-dasharray: 60 400;
  opacity: 0;
  animation: shoot 11s linear infinite;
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
.drop {
  mix-blend-mode: screen;
  transform-box: fill-box;
  transform-origin: center;
  animation: sparkle 1.4s ease-in-out infinite;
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
    transform: translate(1500px, 20px);
  }
  90% {
    opacity: 1;
  }
  96% {
    opacity: 0;
    transform: translate(1150px, 140px);
  }
  100% {
    opacity: 0;
    transform: translate(1150px, 140px);
  }
}
/* Animations coupées : décor immobile, étoiles et lampes allumées sans clignoter */
:global(html.game-still) .amb * {
  animation: none !important;
}
:global(html.game-still) .shooting,
:global(html.game-still) .drop {
  display: none;
}
@media (prefers-reduced-motion: reduce) {
  .amb * {
    animation: none !important;
  }
  .shooting,
  .drop {
    display: none;
  }
}
</style>
