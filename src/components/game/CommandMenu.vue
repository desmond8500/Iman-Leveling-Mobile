<template>
  <nav class="cmds gba-box" aria-label="Commandes">
    <button
      v-for="(c, i) in items"
      :key="c.id"
      type="button"
      class="cmd gba-option"
      :class="{ on: active === i }"
      :disabled="c.disabled"
      @pointerenter="active = i"
      @focus="active = i"
      @click="$emit('select', c.id)"
    >
      {{ c.label }}
    </button>
  </nav>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { Command } from './types';

/** Menu de commandes style console portable (curseur ▶ sur la commande pointée). */
defineProps<{ items: readonly Command[] }>();
defineEmits<{ select: [id: string] }>();
const active = ref(0);
</script>

<style scoped>
.cmds {
  display: flex;
  flex-direction: column;
  padding: 8px 6px;
}
.cmd {
  font-size: 14px;
  text-transform: uppercase;
}
</style>
