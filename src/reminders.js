import path from 'node:path';
import {homedir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {needsVerification} from '../web/calendar.js';
import {only,requireThat} from './validation.js';

// Morning reminders while TaskForge is closed.
// A daily job, registered with the computer's own scheduler (Task Scheduler on
// Windows, launchd on a Mac, cron on Linux), runs tools/remind.mjs. It reads
// the open docket and shows one desktop notification. Nothing leaves the
// computer and nothing is changed in the workspace.

export const taskName = 'TaskForge IP reminders';
const label = 'com.taskforge-ip.reminders';
const cronTag = '# taskforge-ip-reminders';
const folder = () => path.join(homedir(), '.taskforge-ip');
export const settingsFile = () => path.join(folder(), 'reminders.json');
export const lastRunFile = () => path.join(folder(), 'reminders-last.json');
export const remindScript = () => fileURLToPath(new URL('../tools/remind.mjs', import.meta.url));

function dayIn(zone, now) {
  let parts;
  try { parts = new Intl.DateTimeFormat('en-CA', {timeZone: zone || undefined, year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(now); }
  catch { parts = new Intl.DateTimeFormat('en-CA', {year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(now); }
  return ['year', 'month', 'day'].map(k => parts.find(p => p.type === k).value).join('-');
}
const addDays = (date, n) => new Date(Date.parse(date + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);

// Open deadlines and unfinished tasks grouped the way the Today page shows
// them. Each deadline is judged in its own recorded time zone; tasks, which
// have no zone, in the computer's own.
export function docketSummary(db, {now = new Date(), days = 7} = {}) {
  const rows = db.prepare(`SELECT r.id,r.title,r.source,d.due,d.zone,d.basis,d.verification,d.reviewer,d.verifiedAt,d.responsible
    FROM records r JOIN ip_deadline d ON d.id=r.id WHERE r.deleted=0 AND d.state='Open' ORDER BY d.due`).all();
  const out = {overdue: [], today: [], soon: [], unverified: []};
  for (const r of rows) {
    const today = dayIn(r.zone, now), due = String(r.due).slice(0, 10);
    const item = {id: r.id, title: r.title, due, zone: r.zone, responsible: r.responsible || ''};
    if (due < today) out.overdue.push(item);
    else if (due === today) out.today.push(item);
    else if (due <= addDays(today, days)) out.soon.push(item);
    if (needsVerification(r)) out.unverified.push(item);
  }
  out.tasks = {overdue: [], today: [], soon: []};
  const tasks = db.prepare(`SELECT r.id,r.title,t.due FROM records r JOIN ip_task t ON t.id=r.id
    WHERE r.deleted=0 AND t.state<>'Done' AND t.due IS NOT NULL AND t.due<>'' ORDER BY t.due`).all();
  const local = dayIn('', now);
  for (const r of tasks) {
    const due = String(r.due).slice(0, 10), item = {id: r.id, title: r.title, due, task: true};
    if (due < local) out.tasks.overdue.push(item);
    else if (due === local) out.tasks.today.push(item);
    else if (due <= addDays(local, days)) out.tasks.soon.push(item);
  }
  return out;
}

const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);
const shortDate = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'});

// The notification text, or null when there is nothing to say. The first
// line counts; the second names the most urgent items, deadlines first.
export function reminderText(summary, {always = false} = {}) {
  const {overdue, today, soon, unverified} = summary;
  const tasks = summary.tasks || {overdue: [], today: [], soon: []};
  const parts = [];
  const late = overdue.length + tasks.overdue.length;
  const count = (dates, todo, what) => {
    const bits = [dates.length && plural(dates.length, 'date'), todo.length && plural(todo.length, 'task')].filter(Boolean);
    if (bits.length) parts.push(bits.join(' and ') + ' ' + what);
  };
  count(overdue, tasks.overdue, 'overdue');
  count(today, tasks.today, 'due today');
  count(soon, tasks.soon, 'due in the next 7 days');
  if (unverified.length) parts.push(plural(unverified.length, 'open date') + ' still to verify');
  if (!parts.length) return always ? {title: 'TaskForge IP docket', body: 'Nothing overdue or due in the next 7 days, and every open date is verified.'} : null;
  const urgent = [...overdue, ...tasks.overdue, ...today, ...tasks.today, ...soon, ...tasks.soon].slice(0, 3);
  const names = urgent.map(r => r.title + ' (' + (r.task ? 'task, ' : '') + shortDate(r.due) + ')').join('; ');
  const lead = urgent.length ? (late ? 'Most urgent: ' : 'Next: ') + names : 'Open Today in TaskForge to verify them.';
  return {title: late ? 'TaskForge IP: ' + late + ' overdue' : 'TaskForge IP docket', body: parts.join(', ') + '.\n' + lead};
}

const run = (cmd, args, options = {}) => spawnSync(cmd, args, {encoding: 'utf8', windowsHide: true, timeout: 30000, ...options});

// Show one desktop notification. Text goes in as arguments or environment
// variables, never pasted into a script, so no title can run as a command.
export function notify({title, body}, {platform = process.platform, exec = run} = {}) {
  if (platform === 'win32') {
    const toast = `$ErrorActionPreference='Stop'
[Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime] | Out-Null
$x=[Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText04)
$t=$x.GetElementsByTagName('text')
$lines=$env:TF_BODY -split [char]10,2
$t.Item(0).AppendChild($x.CreateTextNode($env:TF_TITLE)) | Out-Null
$t.Item(1).AppendChild($x.CreateTextNode($lines[0])) | Out-Null
if($lines.Count -gt 1){$t.Item(2).AppendChild($x.CreateTextNode($lines[1])) | Out-Null}
$n=[Windows.UI.Notifications.ToastNotification]::new($x)
$n.Tag='docket';$n.Group='taskforge-ip'
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe').Show($n)`;
    const env = {...process.env, TF_TITLE: title, TF_BODY: body};
    const shown = exec('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', toast], {env});
    if (shown.status === 0) return true;
    // Older or locked-down Windows: a plain message box that closes itself after 10 minutes.
    return exec('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '(New-Object -ComObject WScript.Shell).Popup($env:TF_BODY,600,$env:TF_TITLE,64) | Out-Null'], {env}).status === 0;
  }
  if (platform === 'darwin')
    return exec('osascript', ['-e', 'on run argv', '-e', 'display notification (item 2 of argv) with title (item 1 of argv)', '-e', 'end run', title, body]).status === 0;
  return exec('notify-send', ['--app-name=TaskForge IP', title, body]).status === 0;
}

export function readSettings() {
  try {
    const s = JSON.parse(readFileSync(settingsFile(), 'utf8'));
    return {enabled: s.enabled === true, time: /^\d\d:\d\d$/.test(s.time) ? s.time : '08:00', node: s.node || '', script: s.script || ''};
  } catch { return {enabled: false, time: '08:00', node: '', script: ''}; }
}
export function readLastRun() {
  try { return JSON.parse(readFileSync(lastRunFile(), 'utf8')); } catch { return null; }
}
function write(file, value) {
  mkdirSync(folder(), {recursive: true, mode: 0o700});
  writeFileSync(file, JSON.stringify(value, null, 2), {mode: 0o600});
}
export const saveLastRun = value => write(lastRunFile(), value);

const xml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const q = s => '"' + s.replace(/"/g, '') + '"';

// Register or remove the daily job. Returns nothing; throws a readable
// message when the computer's scheduler refuses.
export function schedule({enabled, time, node, script}, {platform = process.platform, exec = run, uid = process.getuid?.()} = {}) {
  const [hour, minute] = time.split(':').map(Number);
  const check = (result, what) => requireThat(result.status === 0, what + (result.stderr ? ': ' + String(result.stderr).trim().split('\n')[0] : ''), 500);
  if (platform === 'win32') {
    if (!enabled) { exec('schtasks.exe', ['/Delete', '/TN', taskName, '/F']); return; }
    // An XML task so a reminder missed while the computer was off or asleep
    // runs as soon as it is back (StartWhenAvailable).
    const start = new Date(); start.setHours(hour, minute, 0, 0);
    const local = new Date(start.getTime() - start.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
    const task = `<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo><Description>Shows overdue and upcoming TaskForge IP docket dates each morning.</Description></RegistrationInfo>
  <Triggers><CalendarTrigger><StartBoundary>${local}</StartBoundary><Enabled>true</Enabled><ScheduleByDay><DaysInterval>1</DaysInterval></ScheduleByDay></CalendarTrigger></Triggers>
  <Principals><Principal id="Author"><LogonType>InteractiveToken</LogonType><RunLevel>LeastPrivilege</RunLevel></Principal></Principals>
  <Settings><StartWhenAvailable>true</StartWhenAvailable><DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries><StopIfGoingOnBatteries>false</StopIfGoingOnBatteries><ExecutionTimeLimit>PT5M</ExecutionTimeLimit><MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy></Settings>
  <Actions Context="Author"><Exec><Command>${xml(node)}</Command><Arguments>${xml(q(script))}</Arguments></Exec></Actions>
</Task>`;
    const file = path.join(folder(), 'reminders-task.xml');
    mkdirSync(folder(), {recursive: true, mode: 0o700});
    writeFileSync(file, Buffer.from('\ufeff' + task, 'utf16le'));
    try { check(exec('schtasks.exe', ['/Create', '/TN', taskName, '/XML', file, '/F']), 'Windows Task Scheduler did not accept the reminder'); }
    finally { rmSync(file, {force: true}); }
    return;
  }
  if (platform === 'darwin') {
    const plist = path.join(homedir(), 'Library', 'LaunchAgents', label + '.plist');
    exec('launchctl', ['bootout', `gui/${uid}/${label}`]);
    if (!enabled) { rmSync(plist, {force: true}); return; }
    mkdirSync(path.dirname(plist), {recursive: true});
    // RunAtLoad also checks once at each login, which covers a computer that
    // was switched off at the reminder time.
    writeFileSync(plist, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>${label}</string>
  <key>ProgramArguments</key><array><string>${xml(node)}</string><string>${xml(script)}</string></array>
  <key>StartCalendarInterval</key><dict><key>Hour</key><integer>${hour}</integer><key>Minute</key><integer>${minute}</integer></dict>
  <key>RunAtLoad</key><true/>
</dict></plist>
`);
    check(exec('launchctl', ['bootstrap', `gui/${uid}`, plist]), 'macOS did not accept the reminder');
    return;
  }
  const current = exec('crontab', ['-l']);
  const kept = (current.status === 0 ? current.stdout : '').split('\n').filter(l => l && !l.includes(cronTag));
  if (enabled) kept.push(`${minute} ${hour} * * * DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/${uid}/bus ${q(node)} ${q(script)} ${cronTag}`);
  check(exec('crontab', ['-'], {input: kept.join('\n') + '\n'}), 'cron did not accept the reminder');
}

export function reminderState(store) {
  const s = readSettings();
  return {enabled: s.enabled, time: s.time, last: readLastRun(), platform: process.platform,
    sample: store.db.prepare("SELECT value FROM settings WHERE key='mode'").get()?.value === 'demo'};
}

// POST /api/reminders: save {enabled,time} or send a test notification now.
export function reminderAction(store, input, {platform = process.platform, exec = run, node = process.execPath, script = remindScript()} = {}) {
  requireThat(input && typeof input === 'object', 'Unexpected fields');
  if (input.action === 'test') {
    only(input, ['action']);
    const text = reminderText(docketSummary(store.db), {always: true});
    requireThat(notify(text, {platform, exec}), 'This computer did not show the notification. Check that notifications are allowed for TaskForge, PowerShell or Script Editor.', 500);
    return {...reminderState(store), shown: text};
  }
  only(input, ['action', 'enabled', 'time']);
  requireThat(input.action === 'save', 'Unknown reminder action');
  requireThat(typeof input.enabled === 'boolean', 'Choose on or off');
  const time = input.time ?? '08:00';
  requireThat(typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time), 'Enter a time such as 08:00');
  const state = reminderState(store);
  requireThat(!state.sample || !input.enabled, 'Reminders read your own workspace. Turn them on from TaskForge, not the sample workspace.');
  const next = {enabled: input.enabled, time, node, script};
  schedule({...next, enabled: next.enabled || offsiteEnabled()}, {platform, exec});
  write(settingsFile(), next);
  return reminderState(store);
}

// The same daily job also makes the off-site backup (src/offsite.js), so it
// stays registered while either is on.
export function offsiteEnabled() {
  const on = name => { try { return JSON.parse(readFileSync(path.join(folder(), name), 'utf8')).enabled === true; } catch { return false; } };
  // Off-site backups and the daily USPTO check share the job too.
  return on('offsite.json') || on('watch.json');
}
export function syncJob({node = process.execPath, script = remindScript(), platform, exec} = {}) {
  const s = readSettings();
  const next = {...s, node, script};
  schedule({...next, enabled: s.enabled || offsiteEnabled()}, {platform, exec});
  write(settingsFile(), next);
}

// Called by the launcher. Moving or updating the TaskForge folder, or
// updating Node.js, changes the paths the job runs; re-register quietly.
export function refreshSchedule({node = process.execPath, script = remindScript(), platform, exec} = {}) {
  const s = readSettings();
  if (!(s.enabled || offsiteEnabled()) || (s.node === node && s.script === script && existsSync(script))) return false;
  const next = {...s, node, script};
  schedule({...next, enabled: true}, {platform, exec});
  write(settingsFile(), next);
  return true;
}
