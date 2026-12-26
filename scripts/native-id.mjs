// Empreinte de la partie Android : code natif, réglages Capacitor et versions des composants natifs.
// Une mise à jour automatique ne remplace que la partie web : elle n'est proposée qu'aux APK qui ont
// exactement la même empreinte. Sinon, il faut installer une nouvelle APK.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = `${dirname(dirname(fileURLToPath(import.meta.url)))}/`;
/** Recréés à chaque `cap sync` à partir des composants installés, déjà comptés plus bas. */
const GENERATED = /capacitor\.(build|settings)\.gradle$/;

export function nativeId() {
  let files;
  try {
    files = execFileSync('git', ['ls-files', '-z', 'android'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().split('\0');
  } catch {
    return ''; // Pas de dépôt Git (hébergement web) : sans importance, l'app native n'est pas concernée.
  }
  const hash = createHash('sha256');
  for (const file of files.filter((f) => f && !GENERATED.test(f)).sort()) {
    let content = readFileSync(ROOT + file);
    // Le numéro de version change à chaque fois sans rien changer au code natif.
    if (file.endsWith('app/build.gradle')) content = content.toString().replace(/^\s*(versionCode|versionName)\b.*$/gm, '');
    hash.update(file).update('\0').update(content).update('\0');
  }
  const lock = JSON.parse(readFileSync(ROOT + 'package-lock.json', 'utf8')).packages;
  const { dependencies } = JSON.parse(readFileSync(ROOT + 'package.json', 'utf8'));
  for (const name of Object.keys(dependencies).filter((n) => n.includes('capacitor')).sort()) {
    hash.update(`${name}@${lock[`node_modules/${name}`].version}\0`);
  }
  hash.update(readFileSync(ROOT + 'capacitor.config.ts'));
  return hash.digest('hex').slice(0, 16);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(nativeId());
