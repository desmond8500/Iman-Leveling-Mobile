// Publie la version en cours pour les mises à jour automatiques (publication « maj » du dépôt).
// Lancé par check.yml sur main ; ne fait rien si cette version, ou une plus récente, est déjà publiée.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { nativeId } from './native-id.mjs';

const TAG = 'maj';
const KEEP = 3;
const run = (cmd, args, options = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'inherit'], ...options })?.toString() ?? '';
const gh = (...args) => run('gh', args);
const order = (v) => v.split('.').reduce((n, x) => n * 1000 + Number(x), 0);

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
let published = null;
try {
  const body = JSON.parse(gh('release', 'view', TAG, '--json', 'body')).body;
  published = JSON.parse(/```json\s*([\s\S]*?)```/.exec(body)[1]).version;
} catch {
  console.log('Première publication.');
}
if (published && order(version) <= order(published)) {
  console.log(`Version ${published} déjà publiée : rien à faire pour ${version}.`);
  process.exit(0);
}

run('npm', ['run', 'build'], { stdio: 'inherit' });
const file = `iman-${version}.zip`;
rmSync(file, { force: true });
run('zip', ['-qr9', `../${file}`, '.'], { cwd: 'dist' });
const zip = readFileSync(file);
const manifest = { version, native: nativeId(), file, sha256: createHash('sha256').update(zip).digest('hex'), size: zip.length };
if (!manifest.native) throw new Error('Empreinte Android introuvable.');
writeFileSync(
  'maj.md',
  `Fichiers lus par l'application Android pour se mettre à jour toute seule. Pour installer l'app, prends plutôt la dernière APK.\n\n\`\`\`json\n${JSON.stringify(manifest, null, 2)}\n\`\`\`\n`,
);

if (published === null) {
  try {
    gh('release', 'create', TAG, '--title', 'Mises à jour automatiques', '--notes', 'En préparation.', '--prerelease', '--latest=false', '--target', process.env.GITHUB_SHA);
  } catch {
    console.log('La publication existe déjà.');
  }
}
writeFileSync('maj.json', JSON.stringify(manifest));
// Le fichier d'abord, sa description ensuite : une app ne voit jamais une version sans son fichier.
gh('release', 'upload', TAG, file, '--clobber');
gh('release', 'upload', TAG, 'maj.json', '--clobber');
gh('release', 'edit', TAG, '--notes-file', 'maj.md');
console.log('Publié :', manifest);

const zips = JSON.parse(gh('release', 'view', TAG, '--json', 'assets')).assets.map((a) => a.name).filter((n) => /^iman-\d+\.\d+\.\d+\.zip$/.test(n));
for (const old of zips.sort((a, b) => order(b.slice(5, -4)) - order(a.slice(5, -4))).slice(KEEP)) gh('release', 'delete-asset', TAG, old, '--yes');
