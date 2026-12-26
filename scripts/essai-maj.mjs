// Essai des mises à jour automatiques sur un Android émulé. L'APK installée se dit « 0.0.1 » : elle doit
// trouver la version publiée, la télécharger, l'appliquer au lancement suivant sans perdre les données,
// puis revenir en arrière si une version ne démarre pas.
import { createHash } from 'node:crypto';
import { APP, adb, check, finish, page, sh, shot, wait } from './essai-android.mjs';

const start = async (ms = 9000) => {
  sh(`am start -n ${APP}/.MainActivity`);
  await wait(ms);
  return page();
};
const label = (js) => js(`document.querySelector('.app-version')?.textContent.trim()`);
const list = (js) => js(`Capacitor.nativePromise('CapacitorUpdater','list',{}).then(r=>JSON.stringify(r.bundles.map(b=>b.version+' '+b.status)))`);
const settings = async (js) => {
  await js(`location.href='/tabs/settings'`);
  await wait(7000);
  return page();
};

adb('install', '-r', 'essai.apk');
sh('logcat -c');
let js = await settings(await start());
check('l’APK part de 0.0.1', String(await label(js)).includes('0.0.1'), await label(js));
await js(`Capacitor.nativePromise('Preferences','set',{key:'essai',value:'garde'})`);

let text = '';
for (let i = 0; i < 40; i++) {
  text = String(await js(`[...document.querySelectorAll('.card')].find(c=>c.textContent.includes('Mises à jour automatiques'))?.innerText`));
  if (/Vérifier maintenant|Télécharger maintenant/.test(text) && i % 10 === 2) {
    await js(`[...document.querySelectorAll('ion-button')].find(b=>/Vérifier maintenant|Télécharger maintenant/.test(b.textContent)).click()`);
  }
  if (/est prête|nouvelle APK/.test(text)) break;
  await wait(3000);
}
await js(`document.querySelector('.app-version').scrollIntoView()`);
await wait(500);
shot('1-prete');
check('téléchargée et annoncée', /est prête/.test(text), text.replace(/\s+/g, ' '));
console.log('versions :', await list(js));
check('rien ne change pendant l’utilisation', String(await label(js)).includes('0.0.1'));

sh(`am force-stop ${APP}`);
await wait(1500);
js = await settings(await start(14000));
const updated = String(await label(js));
await js(`document.querySelector('.app-version').scrollIntoView()`);
await wait(500);
shot('2-appliquee');
check('appliquée au lancement suivant', /v\d/.test(updated) && !updated.includes('0.0.1'), updated);
check('données gardées', (await js(`Capacitor.nativePromise('Preferences','get',{key:'essai'}).then(r=>r.value)`)) === 'garde');

await wait(20000);
sh(`am force-stop ${APP}`);
await wait(1500);
js = await settings(await start());
check('toujours en place ensuite', (await label(js)) === updated, await label(js));

const broken = `https://github.com/desmond8500/Iman-Leveling-Mobile/archive/${process.env.GITHUB_SHA}.zip`;
const sum = createHash('sha256').update(Buffer.from(await (await fetch(broken)).arrayBuffer())).digest('hex');
// Le code source du dépôt n'est pas une app compilée : il ne peut pas démarrer.
console.log('version cassée :', await js(`Capacitor.nativePromise('CapacitorUpdater','download',{url:'${broken}',version:'9.9.9',checksum:'${sum}'}).then(b=>b.status,e=>'refus '+e.message)`));
await wait(20000);
console.log('versions :', await list(js));
sh(`am force-stop ${APP}`);
await wait(1500);
sh(`am start -n ${APP}/.MainActivity`);
await wait(6000);
shot('3-cassee');
await wait(34000);
js = await settings(await page());
shot('4-retour');
check('retour à la version qui marche', (await label(js)) === updated, `${await label(js)} ${await list(js)}`);
sh(`am force-stop ${APP}`);
await wait(1500);
js = await settings(await start(14000));
check('la version cassée n’est pas réessayée', (await label(js)) === updated, `${await label(js)} ${await list(js)}`);
finish(/Capacitor\/Console|FATAL|AndroidRuntime|[Cc]apgo|CapacitorUpdater|DownloadService|DownloadWorker|WM-|HttpEngine/);
