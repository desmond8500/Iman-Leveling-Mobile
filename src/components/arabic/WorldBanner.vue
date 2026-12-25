<template>
  <!-- Panorama d'un monde, dessiné par le code (aucune image à charger). -->
  <svg viewBox="0 0 400 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient :id="`sky${world}-${uid}`" x1="0" y1="0" x2="0" y2="1"><stop offset="0" :stop-color="t.sky[0]" /><stop offset="1" :stop-color="t.sky[1]" /></linearGradient>
    </defs>
    <rect width="400" height="180" :fill="`url(#sky${world}-${uid})`" />
    <template v-if="world !== 2">
      <circle v-for="([x, y, r], i) in STARS" :key="i" :cx="x" :cy="y" :r="r" fill="#fff" opacity=".75" />
      <path d="M338 22a19 19 0 1 0 17 28a15 15 0 1 1-17-28Z" fill="#ffe9ac" />
    </template>

    <template v-if="world === 1">
      <path d="M0 122Q52 74 110 112Q160 66 226 108Q290 62 400 116V180H0Z" fill="#2f6b72" />
      <path d="M0 140Q80 104 170 136Q270 100 400 138V180H0Z" fill="#256354" />
      <path d="M214 128Q176 142 216 154Q262 166 206 180H262Q306 164 252 152Q218 142 230 128Z" fill="#69b6cf" />
      <path d="M0 162Q60 146 150 160Q190 168 200 180H0ZM400 158Q330 146 272 164Q262 172 262 180H400Z" :fill="t.ground[0]" />
      <WorldMotif kind="palm" transform="translate(48 166)" /><WorldMotif kind="palm" transform="translate(98 164) scale(.7)" /><WorldMotif kind="palm" transform="translate(346 166) scale(.9)" /><WorldMotif kind="bush" transform="translate(300 170) scale(.7)" />
    </template>

    <template v-else-if="world === 2">
      <path d="M150 116V58Q150 18 200 12Q250 18 250 58V116Z" fill="#22315f" /><path d="M150 116V58Q150 18 200 12Q250 18 250 58V116Z" fill="none" stroke="#b98a56" stroke-width="7" />
      <path d="M210 36a15 15 0 1 0 13 23a12 12 0 1 1-13-23Z" fill="#ffe9ac" /><circle cx="176" cy="50" r="1.600" fill="#fff" /><circle cx="186" cy="84" r="1.600" fill="#fff" /><circle cx="228" cy="92" r="1.600" fill="#fff" />
      <g v-for="x in [18, 288]" :key="x"><path :d="`M${x} 62h94v7h-94ZM${x} 108h94v7h-94Z`" fill="#8a5a36" /><rect v-for="(b, i) in BOOKS" :key="i" :x="x + 6 + i * 12" :y="62 - b[0]" width="10" :height="b[0]" rx="1.500" :fill="b[1]" /><circle v-for="i in 5" :key="`r${i}`" :cx="x + i * 16" cy="99" r="8" fill="#f0dfb4" stroke="#b98a56" stroke-width="2.500" /></g>
      <rect y="150" width="400" height="30" :fill="t.ground[0]" /><rect y="143" width="400" height="10" rx="2" fill="#a06c40" />
      <WorldMotif kind="ink" transform="translate(142 146) scale(.85)" /><WorldMotif kind="scroll" transform="translate(206 146) scale(.85)" /><WorldMotif kind="books" transform="translate(268 146) scale(.75)" />
    </template>

    <template v-else-if="world === 3">
      <path d="M0 180V92H40V70H84V96H120V58Q150 26 180 58V94H232V74H272V100H316V80H362V62H400V180Z" fill="#4d2c52" />
      <rect v-for="[x, y] in WINDOWS" :key="x" :x="x" :y="y" width="9" height="14" rx="4.500" fill="#ffc861" opacity=".85" />
      <g v-for="(s, i) in STALLS" :key="i" :transform="`translate(${s[0]} 0)`">
        <path d="M6 118H94V170H6Z" fill="#6f4030" /><path d="M10 146H90V170H10Z" fill="#8f5a38" />
        <circle v-for="k in 6" :key="k" :cx="8 + k * 12" cy="142" r="7" :fill="['#e08a3c', '#c4483a', '#7fae4a'][(k + i) % 3]" />
        <path v-for="k in 5" :key="`a${k}`" :d="`M${(k - 1) * 20} 96H${k * 20}V116a10 10 0 0 1-20 0Z`" :fill="k % 2 ? s[1] : '#f6ead0'" />
      </g>
      <path d="M0 40Q100 76 200 44Q300 76 400 40" stroke="#2a1830" stroke-width="2" fill="none" /><WorldMotif v-for="[x, y] in [[70, 90], [148, 84], [252, 84], [330, 90]]" :key="x" kind="lantern" :transform="`translate(${x} ${y}) scale(.5)`" />
      <rect y="168" width="400" height="12" :fill="t.ground[0]" />
    </template>

    <template v-else-if="world === 4">
      <circle cx="120" cy="112" r="34" fill="#ffd08a" opacity=".85" />
      <path d="M0 124Q90 84 190 126Q290 82 400 120V180H0Z" fill="#b8704a" />
      <g fill="#4a2a30"><g v-for="[x, y, s] in CAMELS" :key="x" :transform="`translate(${x} ${y}) scale(${s})`"><path d="M-22 0V-20Q-24-32-12-33Q-6-46 2-46Q9-46 13-33Q20-32 24-38L29-52Q31-58 40-55L45-51L43-47L36-46L30-28Q26-20 18-19V0H14V-17H-14L-17-14V0Z" /></g></g>
      <path d="M0 148Q120 112 240 148Q320 126 400 146V180H0Z" fill="#c4855a" /><path d="M0 166Q110 148 230 168Q330 152 400 164V180H0Z" :fill="t.ground[0]" />
      <WorldMotif kind="tent" transform="translate(338 168) scale(.85)" /><WorldMotif kind="palm" transform="translate(36 166) scale(.8)" />
    </template>

    <template v-else>
      <path d="M0 180V130H70V104H110V180ZM400 180V130H330V104H290V180Z" fill="#33336b" />
      <rect x="112" y="92" width="176" height="80" fill="#8f86bd" /><path d="M150 92Q146 40 200 26Q254 40 250 92Z" fill="#3fa39a" /><path d="M176 92Q170 52 200 26Q186 60 190 92Z" fill="#6fcabf" /><path d="M200 26V12" stroke="#f2c94c" stroke-width="3" /><circle cx="200" cy="10" r="4" fill="#f2c94c" />
      <rect x="106" y="86" width="188" height="9" rx="2" fill="#c9c0e6" /><path v-for="x in [124, 164, 204, 244]" :key="x" :d="`M${x} 172V126q0-16 16-20q16 4 16 20v46Z`" fill="#ffcf7a" />
      <rect y="168" width="400" height="12" :fill="t.ground[0]" />
      <WorldMotif kind="column" transform="translate(48 172)" /><WorldMotif kind="column" transform="translate(352 172)" /><WorldMotif kind="books" transform="translate(88 173) scale(.6)" />
    </template>
  </svg>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import WorldMotif from './WorldMotif.vue';
import { themeOf } from './worlds';

const props = defineProps<{ world: number }>();
const uid = useId();
const t = computed(() => themeOf(props.world));

const STARS = [[28, 22, 1.5], [66, 48, 1], [104, 18, 1.8], [146, 36, 1], [188, 14, 1.4], [236, 34, 1.2], [276, 16, 1], [306, 48, 1.6], [382, 74, 1.2]];
const BOOKS: Array<[number, string]> = [[30, '#a8483a'], [36, '#2f8f7a'], [28, '#e0a83c'], [38, '#3d5a9a'], [32, '#a8483a'], [35, '#7a5a9a'], [29, '#2f8f7a']];
const WINDOWS = [[56, 80], [146, 66], [246, 82], [334, 90], [378, 72]];
const STALLS: Array<[number, string]> = [[20, '#c4483a'], [150, '#2f8f7a'], [280, '#d9902f']];
const CAMELS = [[196, 122, 0.55], [240, 114, 0.6], [286, 112, 0.6]];
</script>
