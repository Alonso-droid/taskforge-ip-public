#!/usr/bin/env node
// TaskForge CLI — zero-dependency task manager.
//
//   taskforge add "title" [--priority low|medium|high] [--due YYYY-MM-DD] [--desc "..."]
//   taskforge list [--all | --done] [--open] [--priority p] [--overdue] [query...]
//   taskforge list --sort created|due|priority|title [--desc]
//   taskforge done <id> / taskforge undone <id>
//   taskforge edit <id> [--title t] [--priority p] [--due D|--undue] [--desc "..."]
//   taskforge delete <id>
//   taskforge stats
//   taskforge serve [--port 8787] [--host 127.0.0.1]
//   taskforge clear --yes --count N
//
// Mutations use exact stored IDs. Row numbers are never task identities.

import { realpathSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PRIORITIES } from '../legacy/src/store.js';
import { Workspace, location, safeError } from './workspace.js';
import { preview, migrate, inspect, backup, restore } from './recovery.js';
import { upgradeCopy } from './upgrade.js';
import { seed } from './demo.js';
import { filterTasks, sortTasks, summarize, isOverdue } from '../legacy/src/tasks.js';

const PRIORITY_ICON = { high: '!', medium: '-', low: '~' };

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

/** Parse CLI options: returns {flags: {name: value}, positionals: [..]}. */
export function parseArgs(argv, spec) {
  // spec: { flagName: 'string' | 'boolean' }
  const flags = {};
  const positionals = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const name = arg.slice(2);
      if (!Object.hasOwn(spec, name)) throw new Error(`unknown option --${name}`);
      if (spec[name] === 'boolean') {
        flags[name] = true;
      } else {
        const value = argv[++i];
        if (value === undefined || value.startsWith('--') || value === '-p') throw new Error(`option --${name} needs a value`);
        flags[name] = value;
      }
    } else if (arg === '-p' && Object.hasOwn(spec, 'priority')) {
      const value = argv[++i];
      if (value === undefined || value.startsWith('--') || value === '-p') throw new Error('option -p needs a value');
      flags.priority = value;
    } else {
      positionals.push(arg);
    }
  }
  return { flags, positionals };
}

async function cmdAdd(store, args) {
  const { flags, positionals } = parseArgs(args, {
    priority: 'string', p: 'string', due: 'string', desc: 'string', description: 'string',
  });
  const title = positionals.join(' ').trim();
  if (!title) throw new Error('usage: taskforge add "title" [--priority p] [--due YYYY-MM-DD] [--desc "..."]');
  const priority = flags.priority ?? flags.p ?? 'medium';
  let due = flags.due ?? null;
  if (due && /^\d{4}-\d{2}-\d{2}$/.test(due)) due = `${due}T00:00:00`;
  const description = flags.desc ?? flags.description ?? '';
  const task = await store.add(title, { priority, due, description });
  console.log(`added: ${task.title}  (id: ${task.id}, priority: ${task.priority}${task.due ? `, due ${task.due.slice(0, 10)}` : ''})`);
  return 0;
}

async function cmdList(store, args, now) {
  const { flags, positionals } = parseArgs(args, {
    all: 'boolean', done: 'boolean', open: 'boolean',
    priority: 'string', p: 'string', overdue: 'boolean',
    sort: 'string', desc: 'boolean',
  });
  if ([flags.open, flags.done, flags.all].filter(Boolean).length > 1 ||
      ('sort' in flags && !['created','completed','priority','title','due'].includes(flags.sort)) ||
      (('priority' in flags || 'p' in flags) && !PRIORITIES.includes(flags.priority ?? flags.p)))
    throw new Error('invalid list options');
  let state = 'open';
  if (flags.all) state = 'all';
  else if (flags.done) state = 'done';
  else if (flags.open) state = 'open';
  const query = positionals.join(' ').trim() || undefined;
  const all = await store.list();
  let tasks = filterTasks(all, { state, priority: flags.priority || flags.p, overdue: flags.overdue, query }, now);
  const sort = flags.sort || (state === 'done' ? 'completed' : 'created');
  tasks = sortTasks(tasks, sort, flags.desc);
  if (tasks.length === 0) {
    console.log(state === 'done' ? 'no completed tasks' : 'no open tasks');
    return 0;
  }
  console.log('TASK ID                               PR  DUE          TITLE');
  tasks.forEach(t => {
    const pr = (PRIORITY_ICON[t.priority] + t.priority.slice(0, 1)).padEnd(3);
    const due = (t.due ? t.due.slice(0, 10) + (isOverdue(t, now) ? '!' : '') : '-').padEnd(11);
    const mark = t.done ? 'x' : ' ';
    console.log(`${t.id.padEnd(36)}  [${mark}] ${pr} ${due}  ${t.title}`);
  });
  const s = summarize(all, now);
  console.log(`\n${s.open} open, ${s.done} done, ${s.overdue} overdue`);
  return 0;
}

function exactId(ref) {
  if (!/^[\w-]+$/.test(ref) || /^\d+$/.test(ref))
    throw new Error('Use the full task ID from list. Row numbers are no longer supported.');
  return ref;
}

async function cmdToggle(store, args, wantDone) {
  const [ref] = args;
  if (args.length !== 1) throw new Error('expected one task reference');
  if (!ref) throw new Error(`usage: taskforge ${wantDone ? 'done' : 'undone'} <id>`);
  const id = exactId(ref);
  const updated = await store.update(id, { done: wantDone });
  console.log(`${wantDone ? 'completed' : 'reopened'}: ${updated.title}`);
  return 0;
}

async function cmdEdit(store, args) {
  const [ref, ...rest] = args;
  if (!ref) throw new Error('usage: taskforge edit <id> [--title t] [--priority p] [--due D|--undue] [--desc "..."]');
  const { flags, positionals } = parseArgs(rest, {
    title: 'string', t: 'string',
    priority: 'string', p: 'string',
    due: 'string', undue: 'boolean',
    desc: 'string', description: 'string',
  });
  const id = exactId(ref);
  if (positionals.length || (flags.undue && flags.due !== undefined)) throw new Error('invalid edit arguments');
  const patch = {};
  if ('title' in flags || 't' in flags) patch.title = flags.title ?? flags.t;
  if ('priority' in flags || 'p' in flags) patch.priority = flags.priority ?? flags.p;
  if ('due' in flags) patch.due = /^\d{4}-\d{2}-\d{2}$/.test(flags.due) ? `${flags.due}T00:00:00` : flags.due;
  if (flags.undue) patch.due = null;
  if (flags.desc !== undefined || flags.description !== undefined) patch.description = flags.desc ?? flags.description;
  if (Object.keys(patch).length === 0) throw new Error('nothing to edit (use --title, --priority, --due, --undue, --desc)');
  const updated = await store.update(id, patch);
  console.log(`updated: ${updated.title} (priority: ${updated.priority}${updated.due ? `, due ${updated.due.slice(0, 10)}` : ''})`);
  return 0;
}

async function cmdDelete(store, args) {
  const [ref] = args;
  if (args.length !== 1) throw new Error('expected one task reference');
  if (!ref) throw new Error('usage: taskforge delete <id>');
  const id = exactId(ref);
  await store.remove(id);
  console.log(`archived: ${id}`);
  return 0;
}

async function cmdStats(store, now) {
  const all = await store.list();
  const s = summarize(all, now);
  console.log(`total:        ${s.total}`);
  console.log(`open:         ${s.open}`);
  console.log(`done:         ${s.done}`);
  console.log(`overdue:      ${s.overdue}`);
  console.log(`high prio:    ${s.highPriorityOpen} open`);
  return 0;
}

async function cmdClear(store, args) {
  const tasks = store.list();
  const count = tasks.length;
  const { flags, positionals } = parseArgs(args, { yes:'boolean', count:'string' });
  console.log(`Affected active tasks: ${count}`);
  if (positionals.length || args.length !== 3 || !flags.yes || flags.count !== String(count))
    throw new Error('Review list --all, then clear --yes --count '+count);
  const total = store.clear(tasks.map(t=>t.id));
  console.log(total+' tasks archived. Linked deadlines are unchanged.');
  return 0;
}

// Open the private address in the default browser. Failure is harmless:
// the address is printed in the terminal as well.
function openBrowser(url) {
  const [command, args] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', url]]
    : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
  try { spawn(command, args, { stdio: 'ignore', detached: true, windowsHide: true }).on('error', () => {}).unref(); } catch {}
}

async function cmdServe(store, args) {
  const { flags, positionals } = parseArgs(args, { port: 'string', host: 'string', open: 'boolean' });
  if(positionals.length)throw Error('Unexpected server arguments');
  const port = Number(flags.port || process.env.PORT || 8787);
  const host = flags.host || '127.0.0.1';
  const { startServer } = await import('./server.js');
  const {server,token} = startServer(store, { port, host });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.once('listening', resolve);
  });
  const url = `http://127.0.0.1:${server.address().port}/#${token}`;
  console.log(`TaskForge dashboard: ${url}`);
  console.log('This address is private to this run. Do not share it.');
  if (flags.open) {
    openBrowser(url);
    console.log('\nTaskForge is running and your browser should open by itself.');
    console.log('If it does not, copy the address above into your browser.\n');
    console.log('  ------------------------------------------------------------');
    console.log('   Leave this window open while you work.');
    console.log('   TO STOP TASKFORGE: close this window.');
    if (process.platform === 'darwin') console.log('   If your Mac asks whether to terminate, click Terminate.');
    console.log('   Anything you have saved stays saved when you close it.');
    console.log('  ------------------------------------------------------------\n');
  } else console.log('Ctrl+C to stop.');
  return new Promise(resolve => server.once('close', () => resolve(0)));
}

const HELP = `TaskForge IP • local workspace

commands:
  add "title" [--priority low|medium|high] [--due YYYY-MM-DD] [--desc "..."]
  list [--all|--done] [--priority p] [--overdue] [--sort created|due|priority|title] [--desc] [query...]
  done <id>                    mark a task completed
  undone <id>                  reopen a completed task
  edit <id> [--title t] [--priority p] [--due D | --undue] [--desc "..."]
  delete <id>
  stats
  clear --yes --count N         archive all tasks (review list --all first)
  serve [--port 8787] [--open]   local web dashboard (--open launches the browser)

  demo | status
  preview FILE | import FILE NEW_BACKUP_FOLDER SHA256
  upgrade-copy OLD_DB NEW_DB
  backup NEW_FOLDER | restore BACKUP_FOLDER NEW_DB
storage: ~/.taskforge-ip/workspace.sqlite (override with TASKFORGE_DB)
example:  taskforge add "review PR" -p high --due 2026-12-20
`;

export async function main(argv) {
  const [cmd, ...rest] = argv;
  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') {
    console.log(HELP);
    return 0;
  }
  const print = result => { console.log(JSON.stringify(result,null,2)); return 0; };
  if (cmd==='upgrade-copy' && rest.length===2) return print(upgradeCopy(...rest));
  if (cmd==='restore' && rest.length===2) return print(restore(...rest));
  if (cmd==='status') return print({path:location(),...inspect(location())});
  if (process.env.TASKFORGE_FILE && !process.env.TASKFORGE_DB)
    throw Error('Set TASKFORGE_DB to a new SQLite path. Legacy JSON requires explicit import.');
  const store = new Workspace();
  try {
  if(cmd==='demo' && !rest.length)return print(seed(store));
  if(cmd==='demo-serve' && !rest.length){
    if(store.db.prepare("SELECT value FROM settings WHERE key='mode'").get().value!=='demo')
      throw Error('Refusing to launch a non-demo workspace as a demo.');
    return await cmdServe(store,['--port','0',...(process.env.TASKFORGE_OPEN==='1'?['--open']:[])]);
  }
  if(cmd==='backup' && rest.length===1)return print(backup(store,...rest));
  if(cmd==='preview' && rest.length===1)return print((await preview(rest[0],store)).report);
  if(cmd==='import' && rest.length===3)return print(await migrate(store,...rest));
  const now = new Date();
  switch (cmd) {
    case 'add': return await cmdAdd(store, rest);
    case 'list': case 'ls': return await cmdList(store, rest, now);
    case 'done': case 'complete': return await cmdToggle(store, rest, true);
    case 'undone': return await cmdToggle(store, rest, false);
    case 'edit': return await cmdEdit(store, rest);
    case 'delete': case 'rm': return await cmdDelete(store, rest);
    case 'stats': return await cmdStats(store, now);
    case 'clear': return await cmdClear(store, rest);
    case 'serve': case 'web': return await cmdServe(store, rest);
    default:
      throw new Error(`unknown command "${cmd}" (try: taskforge help)`);
  }
  } finally {store.close()}
}

// Entry point: run main() only when this file is executed directly (not imported by tests).
if (process.argv[1] && existsSync(process.argv[1]) &&
    realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((err) => fail(err.errcode?safeError(err).message:err.message));
}
