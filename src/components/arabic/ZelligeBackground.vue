<template>
  <!-- Entrelacs discret, dans la couleur du thème. -->
  <svg class="zellige" aria-hidden="true">
    <defs>
      <pattern :id="id" width="78" height="78" patternUnits="userSpaceOnUse">
        <polygon :points="star" />
        <path d="M39 0v11M39 67v11M0 39h11M67 39h11M0 0l19 19M78 0L59 19M0 78l19-19M78 78L59 59" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" :fill="`url(#${id})`" />
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import { starPoints } from './star';

const id = `zellige-${useId()}`;
const star = starPoints(39, 39, 28);
</script>

<style scoped>
.zellige {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0.12;
  pointer-events: none;
}
polygon,
path {
  fill: none;
  stroke: var(--iman-emerald);
  stroke-width: 1.2;
}
</style>
