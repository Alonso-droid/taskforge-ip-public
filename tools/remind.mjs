// Morning reminder. The computer's scheduler runs this once a day after you
// turn reminders on in Firm settings. It reads your docket, shows one desktop
// notification when something is overdue, due soon or unverified, and records
// when it ran. It changes nothing in your workspace and sends nothing anywhere.
// Usage: node tools/remind.mjs [path/to/workspace.sqlite] [--always]
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 24 || (major === 24 && minor < 14)) process.exit(0);

const {resolve, join} = await import('node:path');
const {homedir} = await import('node:os');
const {existsSync} = await import('node:fs');
const {rememberedWorkspace} = await import('../src/backups.js');
const {docketSummary, reminderText, notify, saveLastRun, readSettings, offsiteEnabled} = await import('../src/reminders.js');

const args = process.argv.slice(2);
const chosen = args.find(a => !a.startsWith('--'));
const db = resolve(chosen || process.env.TASKFORGE_DB || rememberedWorkspace() || join(homedir(), '.taskforge-ip', 'workspace.sqlite'));
const at = new Date().toISOString();
if (!existsSync(db)) {
  saveLastRun({at, workspace: db, error: 'No workspace found yet.'});
  process.exit(0);
}
const {Workspace} = await import('../src/workspace.js');
let store;
try {
  store = new Workspace(db);
  const summary = docketSummary(store.db);
  const {tasks, ...dates} = summary;
  const counts = {...Object.fromEntries(Object.entries(dates).map(([k, v]) => [k, v.length])), tasks: Object.fromEntries(Object.entries(tasks).map(([k, v]) => [k, v.length]))};
  const text = reminderText(summary, {always: args.includes('--always')});
  // The job may run only for off-site backups; then it stays quiet.
  const remind = readSettings().enabled || !offsiteEnabled();
  const shown = text && remind ? notify(text) : false;
  saveLastRun({at, workspace: db, counts, shown, message: text?.body || 'Nothing to remind you about.'});
  // The daily USPTO check, when the user turned it on.
  try {
    const {watchIfDue} = await import('../src/watch.js');
    const run = await watchIfDue(store.db);
    if (run?.found) notify({title: 'TaskForge IP: news from the USPTO', body: run.found + (run.found === 1 ? ' new event' : ' new events') + ' on your patents and trademarks.\nOpen Today > New at the USPTO to review.'});
    if (run?.stopped) notify({title: 'TaskForge IP: USPTO check stopped', body: run.stopped});
  } catch (e) {
    notify({title: 'TaskForge IP: USPTO check failed', body: e.message});
  }
  // Daily backups, even on days TaskForge is not opened: the usual local
  // one, then the off-site copy when it is turned on.
  try {
    const {autoBackup} = await import('../src/backups.js');
    autoBackup(store);
    const {offsiteIfDue} = await import('../src/offsite.js');
    await offsiteIfDue(store);
  } catch (e) {
    notify({title: 'TaskForge IP: backup failed', body: e.message + '\nOpen Storage & backups in TaskForge to fix it.'});
  }
} catch (e) {
  saveLastRun({at, workspace: db, error: e.message});
  process.exitCode = 1;
} finally {
  store?.close();
}
