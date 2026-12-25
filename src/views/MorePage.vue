<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-title>Plus</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="iman-content" :fullscreen="true">
      <div class="wrap">
        <section v-for="g in MENU" :key="g.title">
          <h2>{{ g.title }}</h2>
          <ul class="menu">
            <li v-for="item in g.items" :key="item.href">
              <router-link :to="item.href" class="item">
                <span class="badge">
                  <svg viewBox="0 0 48 48" aria-hidden="true"><polygon :points="star" /></svg>
                  <ion-icon :icon="item.icon" aria-hidden="true" />
                </span>
                <strong>{{ item.title }}</strong>
                <small>{{ item.subtitle }}</small>
              </router-link>
            </li>
          </ul>
        </section>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar } from '@ionic/vue';
import { starPoints } from '@/components/arabic/star';
import { MENU } from '@/data/menu';

const star = starPoints(24, 24, 22.5);
</script>

<style scoped>
section + section {
  margin-top: 22px;
}
h2 {
  margin: 0 4px 10px;
  font-size: 18px;
  font-weight: 500;
}
.menu {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 10px;
}
.item {
  box-sizing: border-box;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 14px;
  border-radius: 18px;
  background: var(--iman-card);
  color: inherit;
  text-decoration: none;
}
.item:active {
  background: var(--iman-card-done);
}
.badge {
  position: relative;
  width: 48px;
  height: 48px;
  margin-bottom: 10px;
  display: grid;
  place-items: center;
}
.badge svg {
  position: absolute;
  inset: 0;
}
.badge polygon {
  fill: var(--iman-bg-top);
  stroke: var(--iman-gold);
  stroke-width: 1.5;
}
.badge ion-icon {
  position: relative;
  font-size: 21px;
  color: var(--iman-gold);
}
strong {
  font-size: 16px;
}
small {
  margin-top: 2px;
  font-size: 13px;
  line-height: 1.35;
  color: var(--iman-text-soft);
}
</style>
