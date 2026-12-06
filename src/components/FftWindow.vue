<template>
  <section class="win gba-box" :aria-label="title || undefined">
    <span v-if="title" class="plate gba-text">{{ title }}</span>
    <div class="body"><slot /></div>
  </section>
</template>

<script setup lang="ts">
defineProps<{ title?: string }>();
</script>

<style scoped>
/* Fenêtre de jeu style console portable : boîte claire à double liseré vert, titre en onglet. */
.win {
  padding: 20px 16px 14px;
  animation: pop 0.2s steps(3) both;
}
.plate {
  position: absolute;
  top: -14px;
  left: 14px;
  padding: 2px 12px;
  border: 3px solid var(--gba-frame-dark);
  border-radius: 6px;
  background: var(--gba-frame-mid);
  color: #ffffff;
  text-shadow: 1px 1px 0 var(--gba-frame-dark);
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.body {
  position: relative;
}
@keyframes pop {
  from {
    opacity: 0;
    transform: scaleY(0.6);
  }
  to {
    opacity: 1;
    transform: scaleY(1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .win {
    animation: none;
  }
}
</style>
