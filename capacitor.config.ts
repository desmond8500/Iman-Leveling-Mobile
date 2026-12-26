import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.iman.leveling',
  appName: 'Iman Leveling',
  webDir: 'dist',
  plugins: {
    // Mises à jour automatiques, gérées par l'app (src/services/updates.ts). Aucune donnée n'est
    // envoyée à l'éditeur du composant : ses trois adresses par défaut sont vidées.
    CapacitorUpdater: {
      autoUpdate: 'off',
      updateUrl: '',
      statsUrl: '',
      channelUrl: '',
      appReadyTimeout: 20000,
      // Une version qui ne démarre pas reste marquée, pour ne pas être téléchargée en boucle.
      autoDeleteFailed: false,
      autoDeletePrevious: false,
    },
    LocalNotifications: { smallIcon: 'ic_stat_iman', iconColor: '#2ecc9a' },
    // Splash natif : image générée depuis resources/splash.png, puis l'animation de l'app prend le relais.
    SplashScreen: {
      launchAutoHide: true,
      launchShowDuration: 800,
      backgroundColor: '#0f3a31',
      showSpinner: false,
    },
  },
};

export default config;
