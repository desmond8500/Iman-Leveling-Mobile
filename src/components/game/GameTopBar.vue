<template>
  <header class="topbar">
    <router-link class="player" :to="avatar.chosen ? '/tabs/rpg/character?edit=1' : '/tabs/rpg/character'" aria-label="Ton personnage">
      <span class="face"><CharacterSprite :id="avatar.id" portrait :size="52" /></span>
      <span class="info">
        <strong class="name">{{ avatar.chosen ? avatar.displayName : 'Iman Leveling' }}</strong>
        <span class="lvl">Niv. {{ level.level }}</span>
        <span class="bar" role="progressbar" aria-label="Expérience" :aria-valuenow="level.hasanatIntoLevel" aria-valuemin="0" :aria-valuemax="level.hasanatForNext">
          <span class="fill" :style="{ width: `${xpPct}%` }" />
          <span class="xp">EXP {{ fmt(level.hasanatIntoLevel) }} / {{ fmt(level.hasanatForNext) }}</span>
        </span>
      </span>
    </router-link>

    <div class="wallet">
      <span class="chip" title="Hasanat gagnées">
        <img class="coin" :src="worldArt('ico-piece')" alt="" />
        <span>{{ fmt(progress.totalHasanat) }}</span>
      </span>
      <span class="chip" title="Lieux terminés">
        <img class="gem" :src="worldArt('ico-diamant')" alt="" />
        <span>{{ cleared }}/{{ rpg.places.length }}</span>
      </span>
      <router-link class="gear" to="/tabs/rpg/settings" aria-label="Paramètres du jeu">
        <ion-icon :icon="settingsSharp" />
      </router-link>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { IonIcon } from '@ionic/vue';
import { settingsSharp } from 'ionicons/icons';
import CharacterSprite from '@/components/CharacterSprite.vue';
import { worldArt } from '@/data/world';
import { useAvatarStore } from '@/stores/avatar';
import { useProgressStore } from '@/stores/progress';
import { useRpgStore } from '@/stores/rpg';
import { isPlaceCleared } from '@/utils/rpg';

/** Barre du haut des écrans du parcours : joueur, niveau, compteurs et accès aux réglages du jeu. */
const avatar = useAvatarStore();
const progress = useProgressStore();
const rpg = useRpgStore();

const level = computed(() => progress.levelInfo);
const xpPct = computed(() => (level.value.hasanatForNext ? Math.min(100, (level.value.hasanatIntoLevel / level.value.hasanatForNext) * 100) : 0));
const cleared = computed(() => rpg.places.filter((p) => isPlaceCleared(p, rpg.progress)).length);
const nf = new Intl.NumberFormat('fr-FR');
const fmt = (n: number) => nf.format(Math.floor(n));

onMounted(() => {
  if (!avatar.loaded) void avatar.load();
  if (!rpg.loaded) void rpg.load();
});
</script>

<style scoped>
.topbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
}
a {
  text-decoration: none;
}
.player {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 300px;
  flex: 1 1 auto;
  padding: 4px 12px 4px 4px;
  border: 2px solid #f6c544;
  border-radius: 40px 14px 14px 40px;
  background: linear-gradient(180deg, #1c6a4b, #134a37);
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.35);
  color: #ffffff;
}
.face {
  flex: none;
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border: 3px solid #ffffff;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 35%, #e9fbff, #a6dcef);
  overflow: hidden;
}
.info {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  flex: 1;
  line-height: 1.15;
}
.name {
  overflow: hidden;
  font-size: 13px;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}
.lvl {
  font-size: 13px;
  font-weight: 800;
}
.bar {
  position: relative;
  display: block;
  height: 16px;
  min-width: 120px;
  border-radius: 8px;
  background: #0b2a1e;
  overflow: hidden;
}
.fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 8px;
  background: linear-gradient(180deg, #8ef06a, #3fbf55);
}
.xp {
  position: relative;
  display: block;
  padding: 0 8px;
  font-size: 10px;
  font-weight: 800;
  line-height: 16px;
  text-shadow: 0 1px 0 rgba(0, 0, 0, 0.6);
  white-space: nowrap;
}
.wallet {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 6px;
}
.chip {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 84px;
  padding: 3px 12px 3px 3px;
  border: 2px solid rgba(255, 255, 255, 0.25);
  border-radius: 999px;
  background: rgba(11, 34, 46, 0.9);
  color: #ffffff;
  font-size: 14px;
  font-weight: 800;
}
.coin,
.gem {
  flex: none;
  width: 24px;
  height: 24px;
}
.coin,
.gem {
  object-fit: contain;
}
.gear {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-radius: 50%;
  background: linear-gradient(180deg, #2f7a5a, #155a40);
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.35);
  color: #ffffff;
  font-size: 24px;
}
/* Écran peu haut (téléphone à l'horizontale) : barre plus compacte */
@media (max-height: 560px) {
  .player {
    max-width: 240px;
    padding: 2px 10px 2px 2px;
  }
  .face {
    width: 40px;
    height: 40px;
    border-width: 2px;
  }
  .face :deep(svg) {
    width: 100%;
    height: 100%;
  }
  .name,
  .lvl {
    font-size: 11px;
  }
  .bar {
    height: 13px;
    min-width: 100px;
  }
  .xp {
    font-size: 9px;
    line-height: 13px;
  }
  .chip {
    min-width: 70px;
    padding: 2px 10px 2px 2px;
    font-size: 12px;
  }
  .coin,
  .gem {
    width: 20px;
    height: 20px;
  }
  .gear {
    width: 32px;
    height: 32px;
    font-size: 20px;
  }
}
@media (max-width: 420px) {
  .wallet {
    flex-direction: column;
    align-items: flex-end;
  }
  .wallet .gear {
    order: -1;
  }
  .chip {
    min-width: 76px;
    font-size: 13px;
  }
  .bar {
    min-width: 0;
  }
}
</style>
