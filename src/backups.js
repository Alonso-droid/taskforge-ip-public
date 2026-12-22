import path from 'node:path';
import {homedir} from 'node:os';
import {existsSync,mkdirSync,readdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {backup,restore} from './recovery.js';
import {only,requireThat} from './validation.js';

// Backups live next to the workspace file: <folder>/backups/<workspace name>/<stamp>.
// Every backup is a verified snapshot made by recovery.backup. A restore always
// writes a new workspace file and leaves the current one untouched.
const keepAutomatic = 30;
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const base = file => path.basename(file).replace(/\.sqlite$/i, '');

export const configFile = () => path.join(homedir(), '.taskforge-ip', 'config.json');

export function backupFolder(store) {
  return path.join(path.dirname(store.file), 'backups', base(store.file));
}

export function listBackups(store) {
  const folder = backupFolder(store);
  if (!existsSync(folder)) return {folder, items: []};
  const items = readdirSync(folder, {withFileTypes: true})
    .filter(d => d.isDirectory() && !d.name.includes('.partial-') && existsSync(path.join(folder, d.name, 'manifest.json')))
    .map(d => {
      const m = JSON.parse(readFileSync(path.join(folder, d.name, 'manifest.json'), 'utf8'));
      return {name: d.name, created: m.created, records: m.records, automatic: d.name.startsWith('auto-')};
    })
    .sort((a, b) => b.created.localeCompare(a.created));
  return {folder, items};
}

export function backupNow(store, automatic = false) {
  const folder = backupFolder(store);
  mkdirSync(folder, {recursive: true, mode: 0o700});
  const name = (automatic ? 'auto-' : '') + stamp();
  backup(store, path.join(folder, name));
  return {name, folder};
}

// Called at start-up: one automatic backup a day, keeping the newest 30.
export function autoBackup(store, now = Date.now()) {
  const records = store.db.prepare('SELECT count(*) n FROM records').get().n;
  if (!records) return null;
  const autos = listBackups(store).items.filter(b => b.automatic);
  if (autos[0] && now - Date.parse(autos[0].created) < 20 * 3600 * 1000) return null;
  const made = backupNow(store, true);
  for (const old of listBackups(store).items.filter(b => b.automatic).slice(keepAutomatic))
    rmSync(path.join(backupFolder(store), old.name), {recursive: true, force: true});
  return made;
}

export function restoreBackup(store, name) {
  requireThat(typeof name === 'string' && /^[\w-]+$/.test(name), 'Choose a backup');
  const source = path.join(backupFolder(store), name);
  requireThat(existsSync(path.join(source, 'manifest.json')), 'Backup not found', 404);
  const target = path.join(path.dirname(store.file), `${base(store.file)}-restored-${stamp()}.sqlite`);
  restore(source, target);
  return {path: target};
}

// The launcher opens this workspace next time. The previous file stays where it is.
export function rememberWorkspace(file) {
  mkdirSync(path.dirname(configFile()), {recursive: true, mode: 0o700});
  writeFileSync(configFile(), JSON.stringify({workspace: file}, null, 2), {mode: 0o600});
}

export function rememberedWorkspace() {
  try {
    const {workspace} = JSON.parse(readFileSync(configFile(), 'utf8'));
    return typeof workspace === 'string' && existsSync(workspace) ? workspace : null;
  } catch { return null; }
}

export function backupAction(store, input) {
  only(input, ['action', 'name']);
  if (input.action === 'create') return backupNow(store);
  requireThat(input.action === 'restore', 'Unknown backup action');
  const restored = restoreBackup(store, input.name);
  if (store.db.prepare("SELECT value FROM settings WHERE key='mode'").get().value !== 'demo') rememberWorkspace(restored.path);
  return restored;
}
