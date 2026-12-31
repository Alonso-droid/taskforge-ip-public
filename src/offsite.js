import path from 'node:path';
import {homedir} from 'node:os';
import {createCipheriv,createDecipheriv,createHash,randomBytes,randomUUID,scryptSync} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {existsSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,renameSync,rmSync,statSync,writeFileSync} from 'node:fs';
import {inspect,restore} from './recovery.js';
import {rememberWorkspace} from './backups.js';
import {only,requireThat,Problem} from './validation.js';

// Off-site backups: one file a day copied to a folder the user chooses (a
// OneDrive, Dropbox or Google Drive folder, or a USB drive), so a lost or
// broken computer does not take the only copy with it. When the folder is
// synced to someone else's servers the file should be encrypted: AES-256-GCM
// with a key derived from the user's passphrase by scrypt, all from Node's
// own crypto. The passphrase is kept in the computer's secure storage so the
// daily job can run unattended; without it nobody can read the file, us
// included.

const folder = () => path.join(homedir(), '.taskforge-ip');
export const offsiteFile = () => path.join(folder(), 'offsite.json');
export const offsiteLastFile = () => path.join(folder(), 'offsite-last.json');
const magic = 'TFIPBACKUP1\n';
const keep = 30;
const minPassphrase = 12;
const kdf = {name: 'scrypt', N: 2 ** 17, r: 8, p: 1};
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
export const fileName = () => `TaskForge-backup-${stamp()}.tfbackup`;

export function readOffsite() {
  try {
    const s = JSON.parse(readFileSync(offsiteFile(), 'utf8'));
    return {enabled: s.enabled === true, folder: typeof s.folder === 'string' ? s.folder : '', encrypt: s.encrypt !== false};
  } catch { return {enabled: false, folder: '', encrypt: true}; }
}
export function readOffsiteLast() {
  try { return JSON.parse(readFileSync(offsiteLastFile(), 'utf8')); } catch { return null; }
}
function write(file, value) {
  mkdirSync(folder(), {recursive: true, mode: 0o700});
  writeFileSync(file, JSON.stringify(value, null, 2), {mode: 0o600});
}

const deriveKey = (passphrase, salt, params = kdf) =>
  scryptSync(Buffer.from(passphrase, 'utf8'), salt, 32, {N: params.N, r: params.r, p: params.p, maxmem: 256 * 1024 * 1024});
const sha256 = data => createHash('sha256').update(data).digest('hex');

// One self-describing file: a magic line, a JSON header line, then the
// compressed snapshot (encrypted when a passphrase is given). The header is
// bound to the ciphertext as authenticated data, so it cannot be altered.
export function pack(snapshot, {passphrase = '', workspace = '', records = 0, created = new Date().toISOString()} = {}) {
  const header = {version: 1, created, workspace, records, sha256: sha256(snapshot), encrypted: Boolean(passphrase)};
  const body = gzipSync(snapshot);
  if (!passphrase) return Buffer.concat([Buffer.from(magic + JSON.stringify(header) + '\n'), body]);
  const salt = randomBytes(16), iv = randomBytes(12);
  Object.assign(header, {kdf: {...kdf, salt: salt.toString('base64')}, cipher: 'aes-256-gcm', iv: iv.toString('base64')});
  const head = Buffer.from(magic + JSON.stringify(header) + '\n');
  const cipher = createCipheriv('aes-256-gcm', deriveKey(passphrase, salt), iv);
  cipher.setAAD(head);
  return Buffer.concat([head, cipher.update(body), cipher.final(), cipher.getAuthTag()]);
}

export function readHeader(bytes) {
  requireThat(Buffer.isBuffer(bytes) && bytes.length > magic.length && bytes.subarray(0, magic.length).toString() === magic, 'This is not a TaskForge backup file.');
  const end = bytes.indexOf(10, magic.length);
  requireThat(end > 0 && end - magic.length < 4096, 'This backup file is damaged.');
  let header;
  try { header = JSON.parse(bytes.subarray(magic.length, end).toString('utf8')); } catch { throw new Problem('This backup file is damaged.'); }
  requireThat(header.version === 1, 'This backup was made by a newer TaskForge. Update TaskForge to restore it.');
  return {header, start: end + 1};
}

export function unpack(bytes, passphrase = '') {
  const {header, start} = readHeader(bytes);
  let body = bytes.subarray(start);
  if (header.encrypted) {
    requireThat(passphrase, 'This backup is encrypted. Enter its passphrase.');
    requireThat(header.cipher === 'aes-256-gcm' && header.kdf?.name === 'scrypt' && body.length > 16, 'This backup file is damaged.');
    const params = header.kdf;
    requireThat([params.N, params.r, params.p].every(Number.isInteger) && params.N <= 2 ** 20 && params.r <= 16 && params.p <= 4, 'This backup file is damaged.');
    const decipher = createDecipheriv('aes-256-gcm', deriveKey(passphrase, Buffer.from(params.salt, 'base64'), params), Buffer.from(header.iv, 'base64'));
    decipher.setAAD(bytes.subarray(0, start));
    decipher.setAuthTag(body.subarray(body.length - 16));
    try { body = Buffer.concat([decipher.update(body.subarray(0, body.length - 16)), decipher.final()]); }
    catch { throw new Problem('Wrong passphrase, or the file was changed after it was made.', 400); }
  }
  let snapshot;
  try { snapshot = gunzipSync(body, {maxOutputLength: 2 * 1024 ** 3}); } catch { throw new Problem('This backup file is damaged.'); }
  requireThat(sha256(snapshot) === header.sha256, 'This backup file is damaged: its checksum does not match.');
  return {header, snapshot};
}

// The passphrase goes to the operating system's secure storage through the
// same path as the USPTO keys. It is stored base64url-encoded so any
// characters are safe on every platform's command line tools.
const encode = s => Buffer.from(s, 'utf8').toString('base64url');
const decode = s => Buffer.from(s, 'base64url').toString('utf8');
export async function savedPassphrase({read} = {}) {
  const {savedKey} = await import('./credentials.js');
  const stored = await (read || savedKey)('backup');
  return stored ? decode(stored) : process.env.TASKFORGE_BACKUP_PASSPHRASE || '';
}

// Folders people usually sync: offered as suggestions, never chosen for them.
export function suggestions(env = process.env, home = homedir()) {
  const out = [];
  const add = (label, dir) => { if (dir && existsSync(dir) && !out.some(o => o.path === dir)) out.push({label, path: dir}); };
  add('OneDrive', env.OneDriveCommercial); add('OneDrive', env.OneDrive);
  add('Dropbox', path.join(home, 'Dropbox'));
  add('Google Drive', path.join(home, 'Google Drive'));
  const cloud = path.join(home, 'Library', 'CloudStorage');
  if (existsSync(cloud)) for (const name of readdirSync(cloud)) add(name.split('-')[0], path.join(cloud, name));
  add('iCloud Drive', path.join(home, 'Library', 'Mobile Documents', 'com~apple~CloudDocs'));
  return out;
}

function checkFolder(dir, workspaceFile) {
  requireThat(typeof dir === 'string' && dir.trim() && path.isAbsolute(dir.trim()), 'Enter the full path of a folder, for example C:\\Users\\you\\OneDrive or /Users/you/Dropbox.');
  const target = path.resolve(dir.trim());
  requireThat(existsSync(target) && statSync(target).isDirectory(), 'That folder does not exist. Create it first, or check the spelling.');
  const home = path.resolve(folder()), local = path.resolve(path.dirname(workspaceFile || home));
  for (const near of [home, local]) requireThat(target !== near && !target.startsWith(near + path.sep), 'Choose a folder outside the TaskForge workspace folder: the point is a second place.');
  const probe = path.join(target, '.taskforge-write-test-' + randomUUID());
  try { writeFileSync(probe, ''); rmSync(probe); } catch { throw new Problem('TaskForge cannot write to that folder. Choose another one.'); }
  return target;
}

// Snapshot the workspace and write one backup file to the off-site folder,
// then keep only the newest 30 there.
export async function offsiteNow(store, {settings = readOffsite(), passphrase} = {}) {
  let temp;
  try {
    requireThat(settings.folder, 'Choose a backup folder first.');
    const target = checkFolder(settings.folder, store.file);
    const secret = settings.encrypt ? (passphrase ?? await savedPassphrase()) : '';
    requireThat(!settings.encrypt || secret, 'The backup passphrase is not saved on this computer. Enter it again in Storage & backups.');
    temp = mkdtempSync(path.join(path.dirname(store.file), '.offsite-'));
    const snap = path.join(temp, 'snapshot.sqlite');
    store.db.prepare('VACUUM INTO ?').run(snap);
    const report = inspect(snap);
    const bytes = pack(readFileSync(snap), {passphrase: secret, workspace: path.basename(store.file), records: report.records});
    const name = fileName(), partial = path.join(target, '.' + name + '.partial');
    writeFileSync(partial, bytes, {mode: 0o600});
    renameSync(partial, path.join(target, name));
    const old = readdirSync(target).filter(f => /^TaskForge-backup-[\d-T]+\.tfbackup$/.test(f)).sort().reverse().slice(keep);
    for (const f of old) rmSync(path.join(target, f), {force: true});
    const result = {at: new Date().toISOString(), file: path.join(target, name), encrypted: Boolean(secret), records: report.records, bytes: bytes.length};
    write(offsiteLastFile(), result);
    return result;
  } catch (e) {
    write(offsiteLastFile(), {at: new Date().toISOString(), error: e.message});
    throw e;
  } finally { if (temp) rmSync(temp, {recursive: true, force: true}); }
}

// Daily: at start-up and from the scheduled job, once every 20 hours.
export async function offsiteIfDue(store, now = Date.now()) {
  const settings = readOffsite();
  if (!settings.enabled || !store.db.prepare('SELECT count(*) n FROM records').get().n) return null;
  if (store.db.prepare("SELECT value FROM settings WHERE key='mode'").get()?.value === 'demo') return null;
  const last = readOffsiteLast();
  if (last && !last.error && now - Date.parse(last.at) < 20 * 3600 * 1000) return null;
  return offsiteNow(store, {settings});
}

// Restore always writes a new workspace beside the current one.
export function restoreFile(store, bytes, passphrase) {
  const {header, snapshot} = unpack(bytes, passphrase);
  const temp = mkdtempSync(path.join(path.dirname(store.file), '.restore-'));
  try {
    const file = path.join(temp, 'snapshot.sqlite');
    writeFileSync(file, snapshot, {mode: 0o600});
    writeFileSync(path.join(temp, 'manifest.json'), JSON.stringify({...inspect(file), created: header.created, sha256: createHash('sha256').update(snapshot).digest('hex')}), {mode: 0o600});
    const base = path.basename(store.file).replace(/\.sqlite$/i, '');
    const target = path.join(path.dirname(store.file), `${base}-restored-${stamp()}.sqlite`);
    const report = restore(temp, target);
    if (store.db.prepare("SELECT value FROM settings WHERE key='mode'").get()?.value !== 'demo') rememberWorkspace(target);
    return {path: target, records: report.records, created: header.created};
  } finally { rmSync(temp, {recursive: true, force: true}); }
}

export async function offsiteState(store, {read} = {}) {
  const s = readOffsite();
  return {...s, last: readOffsiteLast(), suggestions: suggestions(), passphraseSaved: Boolean(await savedPassphrase({read}).catch(() => '')),
    sample: store.db.prepare("SELECT value FROM settings WHERE key='mode'").get()?.value === 'demo'};
}

// POST /api/offsite: save the settings, or back up now.
export async function offsiteAction(store, input, {save, read, job} = {}) {
  requireThat(input && typeof input === 'object', 'Unexpected fields');
  const sample = store.db.prepare("SELECT value FROM settings WHERE key='mode'").get()?.value === 'demo';
  requireThat(!sample, 'Off-site backups copy your own workspace. Set them up from TaskForge, not the sample workspace.');
  if (input.action === 'run') {
    only(input, ['action']);
    await offsiteNow(store);
    return offsiteState(store, {read});
  }
  only(input, ['action', 'enabled', 'folder', 'encrypt', 'passphrase']);
  requireThat(input.action === 'save', 'Unknown backup action');
  requireThat(typeof input.enabled === 'boolean' && typeof input.encrypt === 'boolean', 'Choose on or off');
  const next = {enabled: input.enabled, folder: input.folder ? checkFolder(input.folder, store.file) : '', encrypt: input.encrypt};
  requireThat(!next.enabled || next.folder, 'Choose a backup folder.');
  if (input.passphrase !== undefined && input.passphrase !== '') {
    requireThat(typeof input.passphrase === 'string' && [...input.passphrase].length >= minPassphrase && input.passphrase.length <= 200, `Use a passphrase of at least ${minPassphrase} characters, for example four unrelated words.`);
    const {storeSecret} = await import('./credentials.js');
    await (save || (value => storeSecret('backup', value)))(encode(input.passphrase))
      .catch(() => { throw new Problem('Your computer’s secure storage did not accept the passphrase. On Linux, install a keyring such as GNOME Keyring.', 409); });
  }
  if (next.enabled && next.encrypt) requireThat(input.passphrase || await savedPassphrase({read}), 'Choose a passphrase for the encrypted backups.');
  write(offsiteFile(), next);
  // The settings stand even if the scheduler refuses: TaskForge still makes
  // the copy each time it starts, and the card says the daily job is missing.
  let warning = '';
  try { const {syncJob} = await import('./reminders.js'); (job || syncJob)(); }
  catch (e) { warning = e.message; }
  return {...await offsiteState(store, {read}), warning};
}
