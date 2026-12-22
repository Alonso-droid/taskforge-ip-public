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
const {docketSummary, reminderText, notify, saveLastRun} = await import('../src/reminders.js');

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
  const shown = text ? notify(text) : false;
  saveLastRun({at, workspace: db, counts, shown, message: text?.body || 'Nothing to remind you about.'});
} catch (e) {
  saveLastRun({at, workspace: db, error: e.message});
  process.exitCode = 1;
} finally {
  store?.close();
}
