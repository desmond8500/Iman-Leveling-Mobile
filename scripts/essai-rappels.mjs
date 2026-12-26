// Essai des rappels sur un Android émulé : active les notifications comme le ferait l'utilisateur,
// envoie le rappel d'essai écran éteint, puis avance l'horloge jusqu'à la prochaine prière.
import { writeFileSync } from 'node:fs';
import { APP, adb, check, finish, page, sh, shot, tapSystem, wait } from './essai-android.mjs';

const alarms = () => (sh('dumpsys alarm').match(new RegExp(`tag=\\*walarm\\*:${APP}/[^\\n]*TimedNotificationPublisher`, 'g')) ?? []).length;
const shown = () => {
  const dump = sh('dumpsys notification --noredact');
  return [...dump.matchAll(new RegExp(`NotificationRecord\\([^\\n]*pkg=${APP}[^\\n]*[\\s\\S]*?android\\.title=[^\\n]*`, 'g'))].map((m) => m[0].match(/android\.title=(.*)/)[1]);
};

const sdk = Number(sh('getprop ro.build.version.sdk'));
console.log('Android API', sdk);
adb('install', '-r', 'iman-leveling.apk');
sh('logcat -c');
sh(`am start -n ${APP}/.MainActivity`);
await wait(9000);
let js = await page();
console.log('réglages posés :', await js(`Capacitor.nativePromise('Preferences','set',{key:'iman.settings.v1',value:JSON.stringify({version:1,countryCode:'SN',location:{lat:14.69,lon:-17.45}})}).then(()=>'oui')`));
await js(`location.href='/tabs/settings'`);
await wait(9000);
js = await page();
shot('1-parametres');
console.log('interrupteur :', await js(`(()=>{const t=[...document.querySelectorAll('ion-toggle')].find(e=>e.textContent.includes('Notifications de prière'));if(!t)return 'absent';t.scrollIntoView();t.click();return t.disabled?'grisé':'touché'})()`));
await wait(3000);
shot('2-autorisation');
console.log('fenêtre système :', tapSystem('Allow', 'Autoriser'));
await wait(4000);
shot('3-active');
check('réglage enregistré', String(await js(`Capacitor.nativePromise('Preferences','get',{key:'iman.settings.v1'}).then(r=>r.value)`)).includes('"enabled":true'));
console.log('page :', await js(`[...document.querySelectorAll('.card')].find(c=>c.textContent.includes('Notifications de prière')).innerText`));
console.log('en attente selon le composant :', await js(`Capacitor.nativePromise('LocalNotifications','getPending',{}).then(r=>r.notifications.length,e=>'refus '+e.message)`));
check('alarmes programmées', alarms() > 20, `(${alarms()})`);

console.log('essai :', await js(`(()=>{const b=[...document.querySelectorAll('ion-button')].find(e=>e.textContent.includes("rappel d'essai"));if(!b)return 'bouton absent';b.click();return 'touché'})()`));
await wait(1500);
shot('4-essai');
sh('input keyevent KEYCODE_SLEEP');
await wait(30000);
check('rappel d’essai reçu écran éteint', shown().some((t) => /essai/.test(t)), JSON.stringify(shown()));
sh('input keyevent KEYCODE_WAKEUP');
await wait(1500);
shot('5-verrouillage');
sh('wm dismiss-keyguard');
sh('cmd statusbar expand-notifications');
await wait(2000);
shot('6-volet');
sh('cmd statusbar collapse');

// Une vraie prière : l'app est fermée, l'horloge avance jusqu'à la première alarme.
sh('input keyevent KEYCODE_HOME');
sh('cmd notification cancel-all');
await wait(1000);
sh(`am kill ${APP}`);
adb('root');
await wait(4000);
const next = sh('dumpsys alarm').match(new RegExp(`type=RTC_WAKEUP[^\\n]*origWhen=([0-9: .-]+)[^\\n]*[\\s\\S]{0,60}?`, 'g'));
const lines = sh('dumpsys alarm').split('\n');
const at = [];
lines.forEach((l, i) => {
  if (!l.includes(`:${APP}/`) || !l.includes('TimedNotificationPublisher')) return;
  const w = lines.slice(i, i + 3).join(' ').match(/origWhen=(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)/);
  if (w) at.push(w[1]);
});
at.sort();
console.log('premières alarmes :', at.slice(0, 4), 'total', at.length, next ? '' : '');
if (at[0]) {
  sh('settings put global auto_time 0');
  const [d, t] = at[0].split(' ');
  const [y, mo, da] = d.split('-');
  const [h, mi] = t.split(':');
  const before = new Date(Date.UTC(+y, +mo - 1, +da, +h, +mi) - 60000).toISOString();
  console.log('horloge :', sh(`date ${before.slice(5, 7)}${before.slice(8, 10)}${before.slice(11, 13)}${before.slice(14, 16)}${before.slice(0, 4)}.50; am broadcast -a android.intent.action.TIME_SET >/dev/null`).trim());
  sh('input keyevent KEYCODE_SLEEP');
  await wait(100000);
  check('rappel de prière reçu, app fermée', shown().length > 0, JSON.stringify(shown()));
  console.log('heure :', sh('date').trim());
  sh('input keyevent KEYCODE_WAKEUP');
  await wait(1500);
  shot('7-priere');
}
writeFileSync('essai/alarmes.txt', sh('dumpsys alarm'));
writeFileSync('essai/notifications.txt', sh('dumpsys notification --noredact'));
console.log(sh('logcat -d').split('\n').filter((l) => /LocalNotif|Capacitor\/(Console|LN)|FATAL|AndroidRuntime|Unable to|NotificationService.*iman/i.test(l)).slice(-40).join('\n'));
finish();
