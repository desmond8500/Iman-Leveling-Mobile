// Outils communs aux essais sur Android émulé.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

export const APP = 'com.iman.leveling';
mkdirSync('essai', { recursive: true });
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const adb = (...args) => execFileSync('adb', args, { maxBuffer: 1e9 });
export const sh = (cmd) => {
  try {
    return adb('shell', cmd).toString();
  } catch (e) {
    return `ERREUR ${e.message}`;
  }
};
export const shot = (name) => writeFileSync(`essai/${name}.png`, adb('exec-out', 'screencap', '-p'));
export const failures = [];
export const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'OK    ' : 'ECHEC '} ${label} ${detail}`);
  if (!ok) failures.push(label);
};

/** Exécute du JavaScript dans la page de l'app. */
export async function page() {
  let id = 0;
  let ws;
  for (let i = 0; i < 40 && !ws; i++) {
    const pid = sh(`pidof ${APP}`).trim();
    try {
      adb('forward', 'tcp:9222', `localabstract:webview_devtools_remote_${pid}`);
      const targets = await (await fetch('http://127.0.0.1:9222/json')).json();
      const target = targets.find((t) => t.type === 'page');
      if (target) ws = new WebSocket(target.webSocketDebuggerUrl);
    } catch {
      await wait(1000);
    }
  }
  if (!ws) throw new Error('page introuvable');
  await new Promise((resolve, reject) => ((ws.onopen = resolve), (ws.onerror = () => reject(new Error('connexion refusée')))));
  const waiting = new Map();
  ws.onmessage = (m) => {
    const data = JSON.parse(m.data);
    waiting.get(data.id)?.(data);
    waiting.delete(data.id);
  };
  return (expression) =>
    new Promise((resolve) => {
      waiting.set(++id, (d) => resolve(d.result?.exceptionDetails ? `EXCEPTION ${JSON.stringify(d.result.exceptionDetails.exception?.description)}` : d.result?.result?.value));
      ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true, userGesture: true } }));
      setTimeout(() => waiting.delete(id) && resolve('SANS REPONSE'), 15000);
    });
}

/** Touche un bouton du système (fenêtre d'autorisation). */
export function tapSystem(...labels) {
  sh('uiautomator dump /sdcard/ui.xml');
  const xml = sh('cat /sdcard/ui.xml');
  for (const label of labels) {
    const m = xml.match(new RegExp(`text="${label}"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`, 'i'));
    if (m) {
      sh(`input tap ${(+m[1] + +m[3]) / 2} ${(+m[2] + +m[4]) / 2}`);
      return label;
    }
  }
  return null;
}

/** Termine l'essai : code d'erreur s'il y a eu un échec. */
export function finish(lines = /Capacitor\/Console|FATAL|AndroidRuntime/) {
  const log = sh('logcat -d');
  writeFileSync('essai/journal.txt', log);
  console.log(log.split('\n').filter((l) => lines.test(l)).slice(-120).map((l) => `| ${l.slice(0, 260)}`).join('\n'));
  console.log(failures.length ? `ECHECS : ${failures.join(', ')}` : 'TOUT EST BON');
  process.exit(failures.length ? 1 : 0);
}
