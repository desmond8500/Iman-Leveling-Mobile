<template>
  <section class="hud" aria-label="Ton personnage">
    <div class="face">
      <VectorSprite :look="avatarLook(avatar.id)" portrait :size="44" />
    </div>
    <div class="stats">
      <div class="top gba-text">
        <strong class="name">{{ avatar.displayName }}</strong>
        <span class="lvl">Nv{{ level }}</span>
      </div>
      <div class="stat" role="progressbar" aria-label="Iman (Hasanat du niveau)" :aria-valuenow="into" aria-valuemin="0" :aria-valuemax="forNext">
        <span class="key">IMAN</span>
        <span class="gauge"><i class="fill" :class="tone(into, forNext)" :style="{ width: pct(into, forNext) }" /></span>
      </div>
      <div class="sub gba-text">
        <span>{{ progress.totalHasanat }}</span>
        <span>Nour {{ prayers }}/{{ PRAYERS.length }}</span>
      </div>
      <div class="exp" role="progressbar" aria-label="Nour (prières du jour)" :aria-valuenow="prayers" aria-valuemin="0" :aria-valuemax="PRAYERS.length">
        <span class="key">NOUR</span>
        <span class="gauge thin"><i class="fill nour" :style="{ width: pct(prayers, PRAYERS.length) }" /></span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import VectorSprite from '@/components/VectorSprite.vue';
import { PRAYERS } from '@/data/prayers';
import { avatarLook } from '@/data/sprites';
import { useAvatarStore } from '@/stores/avatar';
import { useProgressStore } from '@/stores/progress';

/**
 * Boîte de statut façon RPG de console portable : nom, niveau, jauge « Iman » (Hasanat vers le
 * niveau suivant, verte puis jaune puis rouge comme des points de vie) et fine jauge « Nour »
 * (prières faites aujourd'hui, comme une barre d'expérience).
 */
const avatar = useAvatarStore();
const progress = useProgressStore();

const level = computed(() => progress.levelInfo.level);
const into = computed(() => progress.levelInfo.hasanatIntoLevel);
const forNext = computed(() => progress.levelInfo.hasanatForNext);
const prayers = computed(() => progress.dayStats(progress.today).prayers);
const ratio = (value: number, max: number) => (max > 0 ? Math.min(1, value / max) : 0);
const pct = (value: number, max: number) => `${Math.round(ratio(value, max) * 100)}%`;
/** Couleur de jauge : la jauge se remplit vers le niveau suivant, donc vert = presque au niveau. */
const tone = (value: number, max: number) => {
  const r = ratio(value, max);
  return r >= 0.5 ? 'high' : r >= 0.2 ? 'mid' : 'low';
};

onMounted(() => {
  if (!avatar.loaded) void avatar.load();
});
</script>

<style scoped>
.hud {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px 5px 5px;
  border: 2px solid var(--gba-status-edge);
  border-radius: 10px 2px 10px 2px;
  background: var(--gba-status);
  box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.08), 0 3px 0 rgba(0, 0, 0, 0.35);
  color: var(--gba-ink);
  min-width: 0;
}
.face {
  flex: none;
  width: 44px;
  height: 44px;
  border: 2px solid var(--gba-status-edge);
  border-radius: 6px;
  overflow: hidden;
  background: linear-gradient(180deg, #a8e0f8 0%, #a8e0f8 62%, #78c860 62%);
}
.face svg {
  display: block;
}
.stats {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 6px;
  font-size: 13px;
  line-height: 1.1;
}
.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-transform: uppercase;
}
.lvl {
  flex: none;
}
.stat,
.exp {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  padding: 1px 2px 1px 0;
  border-radius: 4px;
  background: var(--gba-plate);
}
.key {
  padding: 0 4px;
  color: var(--gba-gold);
  font-family: var(--gba-font);
  font-size: 9px;
  font-weight: 900;
  letter-spacing: 0.04em;
}
.exp .key {
  color: var(--gba-exp);
}
.gauge {
  height: 6px;
  border: 1px solid #f8f8f8;
  border-radius: 3px;
  background: #505860;
  overflow: hidden;
}
.gauge.thin {
  height: 4px;
}
.fill {
  display: block;
  height: 100%;
  transition: width 0.6s steps(12);
}
.fill.high {
  background: linear-gradient(180deg, var(--gba-hp-high) 50%, var(--gba-hp-high-dark) 50%);
}
.fill.mid {
  background: linear-gradient(180deg, var(--gba-hp-mid) 50%, var(--gba-hp-mid-dark) 50%);
}
.fill.low {
  background: linear-gradient(180deg, var(--gba-hp-low) 50%, var(--gba-hp-low-dark) 50%);
}
.fill.nour {
  background: linear-gradient(180deg, var(--gba-exp) 50%, var(--gba-exp-dark) 50%);
}
.sub {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}
@media (prefers-reduced-motion: reduce) {
  .fill {
    transition: none;
  }
}
</style>
