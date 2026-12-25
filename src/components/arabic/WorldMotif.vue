<template>
  <!-- Petit élément de décor, posé sur le sol : l'origine (0, 0) est à son pied. -->
  <g v-if="kind === 'palm'">
    <ellipse cx="0" cy="0" rx="24" ry="5" fill="#000" opacity=".22" />
    <path d="M-4 0Q-1-30 6-58L11-57Q6-28 5 0Z" fill="#7a5a3a" />
    <path d="M8-58Q-14-76-32-54Q-12-62 8-54ZM8-58Q30-78 48-54Q28-62 8-54ZM8-58Q-8-88-26-82Q-4-76 8-54ZM8-58Q24-90 42-82Q18-76 8-54ZM8-58Q6-84 14-92Q18-74 11-54Z" fill="#3f9a63" />
    <circle cx="5" cy="-52" r="3" fill="#c9803a" /><circle cx="11" cy="-51" r="3" fill="#c9803a" />
  </g>
  <g v-else-if="kind === 'bush'">
    <ellipse cx="0" cy="0" rx="26" ry="5" fill="#000" opacity=".22" />
    <path d="M-24 0Q-28-16-13-17Q-10-30 3-26Q17-30 18-15Q28-12 23 0Z" fill="#2f7f55" />
    <path d="M-13-17Q-10-30 3-26Q-3-20-4-12Z" fill="#4aa873" />
    <circle cx="-8" cy="-9" r="2.5" fill="#f2c94c" /><circle cx="10" cy="-15" r="2.5" fill="#f2c94c" />
  </g>
  <g v-else-if="kind === 'ink'">
    <ellipse cx="0" cy="0" rx="24" ry="5" fill="#000" opacity=".25" />
    <path d="M2-26L24-70L29-67L10-24Z" fill="#d9b36c" /><path d="M2-26L6-34L12-31L10-24Z" fill="#6b4a24" />
    <path d="M-18 0Q-22-20-10-24V-30H10V-24Q22-20 18 0Z" fill="#3d5a9a" /><path d="M-14-4Q-16-16-8-20" stroke="#8fb0ee" stroke-width="3" fill="none" stroke-linecap="round" />
  </g>
  <g v-else-if="kind === 'scroll'">
    <ellipse cx="0" cy="0" rx="28" ry="5" fill="#000" opacity=".25" />
    <path d="M-22-44H22V-4H-22Z" fill="#f0dfb4" /><rect x="-27" y="-50" width="54" height="9" rx="4.5" fill="#c79a55" /><rect x="-27" y="-8" width="54" height="9" rx="4.5" fill="#c79a55" />
    <path d="M14-34H-12M14-26H-4M14-18H-14" stroke="#8a6a3c" stroke-width="3" stroke-linecap="round" />
  </g>
  <g v-else-if="kind === 'lantern'">
    <circle cx="0" cy="-30" r="34" fill="#ffc861" opacity=".16" />
    <path d="M-12-6L-15-34L0-54L15-34L12-6Z" fill="#b8792f" /><path d="M-8-9L-10-32L0-44L10-32L8-9Z" fill="#ffd982" /><path d="M0-44V-9M-9-24H9" stroke="#b8792f" stroke-width="2.5" />
    <rect x="-14" y="-7" width="28" height="7" rx="2" fill="#8a5620" /><circle cx="0" cy="-58" r="4" fill="none" stroke="#b8792f" stroke-width="2.5" />
  </g>
  <g v-else-if="kind === 'jar'">
    <ellipse cx="0" cy="0" rx="22" ry="5" fill="#000" opacity=".25" />
    <path d="M-9 0Q-24-14-16-32Q-10-40-10-46H10Q10-40 16-32Q24-14 9 0Z" fill="#c4683f" /><rect x="-13" y="-52" width="26" height="7" rx="3" fill="#e08a5a" />
    <path d="M-18-24L-12-18L-6-24L0-18L6-24L12-18L18-24" stroke="#f3c98a" stroke-width="2.5" fill="none" />
  </g>
  <g v-else-if="kind === 'tent'">
    <ellipse cx="0" cy="0" rx="42" ry="6" fill="#000" opacity=".22" />
    <path d="M0-50L40 0H-40Z" fill="#a8483a" /><path d="M0-50L16 0H-16Z" fill="#f0dfb4" /><path d="M0-34L7 0H-7Z" fill="#3a2320" /><path d="M0-50V-62L13-57L0-53" fill="#f2c94c" stroke="#f2c94c" stroke-width="1.5" />
  </g>
  <g v-else-if="kind === 'rock'">
    <ellipse cx="0" cy="0" rx="28" ry="5" fill="#000" opacity=".22" /><path d="M-26 0L-18-18L-4-26L12-20L25 0Z" fill="#a9794f" /><path d="M-4-26L12-20L25 0H6Z" fill="#865c3b" />
  </g>
  <g v-else-if="kind === 'column'">
    <ellipse cx="0" cy="0" rx="22" ry="5" fill="#000" opacity=".25" />
    <rect x="-18" y="-8" width="36" height="8" rx="2" fill="#d9cfe8" /><rect x="-11" y="-58" width="22" height="50" fill="#b9accf" /><path d="M-5-58V-8M4-58V-8" stroke="#978ab0" stroke-width="2.5" /><path d="M-18-66H18L12-57H-12Z" fill="#d9cfe8" />
  </g>
  <g v-else>
    <ellipse cx="0" cy="0" rx="30" ry="5" fill="#000" opacity=".25" />
    <rect x="-27" y="-13" width="54" height="13" rx="3" fill="#a8483a" /><rect x="-22" y="-26" width="48" height="13" rx="3" fill="#2f8f7a" /><rect x="-26" y="-39" width="44" height="13" rx="3" fill="#e0a83c" />
    <path d="M-20-6.500H20M-15-19.500H19M-19-32.500H11" stroke="#fff" stroke-opacity=".5" stroke-width="2.500" />
  </g>
</template>

<script setup lang="ts">
export type Motif = 'palm' | 'bush' | 'ink' | 'scroll' | 'lantern' | 'jar' | 'tent' | 'rock' | 'column' | 'books';
defineProps<{ kind: Motif }>();
</script>
