// Start TaskForge IP on your own workspace and open it in the browser.
// Usage: node tools/start.mjs [path/to/workspace.sqlite] [--no-open]
// The double-click launchers (Start-TaskForge.cmd, Start-TaskForge.command) run this.
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 24 || (major === 24 && minor < 14)) {
  console.error(`\nTaskForge IP needs Node.js 24.14 or later. This computer has ${process.version}.`);
  console.error('Download the LTS installer from https://nodejs.org, install it, then start TaskForge again.\n');
  process.exit(1);
}

const {resolve, join, dirname} = await import('node:path');
const {homedir} = await import('node:os');
const {mkdirSync} = await import('node:fs');
const {createServer} = await import('node:net');
const {rememberedWorkspace} = await import('../src/backups.js');

const args = process.argv.slice(2);
const chosen = args.find(a => !a.startsWith('--'));
const db = resolve(chosen || process.env.TASKFORGE_DB || rememberedWorkspace() || join(homedir(), '.taskforge-ip', 'workspace.sqlite'));
mkdirSync(dirname(db), {recursive: true});
process.env.TASKFORGE_DB = db;

// Prefer the same port every time so the browser keeps your theme and tabs.
const free = port => new Promise(ok => {
  const probe = createServer().once('error', () => ok(false)).once('listening', () => probe.close(() => ok(true)));
  probe.listen(port, '127.0.0.1');
});
async function alreadyRunning(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/`, {signal: AbortSignal.timeout(2000)});
    return (await res.text()).includes('<title>TaskForge IP');
  } catch { return false; }
}
const preferred = Number(process.env.PORT || 8787);
const preferredFree = await free(preferred);
// Double-clicking Start-TaskForge a second time should not start a second
// copy on the same workspace. If TaskForge already answers on the usual
// port, say where it is and stop.
if (!preferredFree && await alreadyRunning(preferred)) {
  console.log('\nTaskForge IP is already running in another window.');
  console.log('Use the browser tab it opened. If you closed that tab, copy the');
  console.log('address shown in the other TaskForge window into your browser.');
  console.log('To restart, close the other TaskForge window, then double-click');
  console.log('Start-TaskForge again.\n');
  process.exit(2);
}
const port = preferredFree ? preferred : 0;

const {Workspace} = await import('../src/workspace.js');
const {autoBackup} = await import('../src/backups.js');
const store = new Workspace(db);
try {
  const made = autoBackup(store);
  if (made) console.log('Daily backup saved in', made.folder);
} catch (e) {
  console.error('Automatic backup failed:', e.message);
}
try {
  const {offsiteIfDue} = await import('../src/offsite.js');
  const copy = await offsiteIfDue(store);
  if (copy) console.log('Off-site backup saved as', copy.file);
} catch (e) {
  console.error('Off-site backup failed:', e.message, '- open Storage & backups to fix it.');
} finally { store.close(); }

// Morning reminders point at this TaskForge folder and this copy of Node.js.
// If either moved (an update, a new folder), point the daily job here.
try {
  const {refreshSchedule} = await import('../src/reminders.js');
  if (refreshSchedule()) console.log('Morning reminders now use this TaskForge folder.');
} catch (e) {
  console.error('Could not update morning reminders:', e.message);
}

console.log('\nTaskForge IP');
console.log('Workspace:', db, '\n');
// Ctrl+C is not needed, but if someone presses it, end politely.
process.once('SIGINT', () => {
  console.log('\nTaskForge stopped. You can close this window.');
  process.exit(0);
});
// The daily USPTO check, if the user turned it on and it has not run today.
// It runs alongside the app so start-up is not slowed down.
(async () => {
  let watchStore;
  try {
    const {watchIfDue} = await import('../src/watch.js');
    const {readWatch} = await import('../src/watch.js');
    if (!readWatch().enabled) return;
    watchStore = new Workspace(db);
    const run = await watchIfDue(watchStore.db);
    if (run) console.log('USPTO check:', run.checked, 'checked,', run.found, 'new.', run.stopped || '');
  } catch (e) {
    console.error('USPTO check failed:', e.message);
  } finally { watchStore?.close(); }
})();
const {main} = await import('../src/cli.js');
await main(['serve', '--port', String(port), ...(args.includes('--no-open') ? [] : ['--open'])]);
