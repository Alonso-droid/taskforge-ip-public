import path from 'node:path';
import {homedir} from 'node:os';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {savedKey} from './credentials.js';
import {find,isoDay} from './research.js';
import {only,requireThat,Problem} from './validation.js';
import {noteSent} from './sentlog.js';

// USPTO watch: once a day, or when the user presses Check now, ask the USPTO
// what changed for each open US patent application (Open Data Portal
// transactions) and US trademark (TSDR status). It is off until the user
// turns it on with their own keys. Only application or serial numbers and
// the user's own key are sent, one request at a time, and the run stops at
// the first sign that the USPTO wants it to slow down. Findings are listed
// for the user to act on; nothing is written to the workspace by itself.

const folder = () => path.join(homedir(), '.taskforge-ip');
export const watchFile = () => path.join(folder(), 'watch.json');
export const watchStateFile = () => path.join(folder(), 'watch-state.json');
const maxPerRun = 400;
const keepLog = 60;
export const pace = {uspto: 250, tsdr: 1500}; // milliseconds between requests

const readJson = (file, fallback) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return fallback; } };
const write = (file, value) => { mkdirSync(folder(), {recursive: true, mode: 0o700}); writeFileSync(file, JSON.stringify(value, null, 2), {mode: 0o600}); };
export const readWatch = () => { const s = readJson(watchFile(), {}); return {enabled: s.enabled === true, agreedAt: s.agreedAt || ''}; };
export const readWatchState = () => { const s = readJson(watchStateFile(), {}); return {seen: s.seen || {}, news: s.news || [], log: s.log || []}; };

const ended = /abandon|expired|lapsed|withdrawn|revoked|cancel|dead|inactive|surrender|invalid/i;
const us = r => !r.jurisdiction || /^(us|usa|united states)$/i.test(String(r.jurisdiction).trim());

// Which rights to check: US patents and trademarks that are not dead, with
// an application or serial number, and not tied only to closed matters.
export function watchList(db) {
  const rows = db.prepare(`SELECT r.id,r.kind,r.title,p.application,p.jurisdiction,p.status,p.grantNumber,NULL registration FROM records r JOIN ip_patent p ON p.id=r.id WHERE r.deleted=0
    UNION ALL SELECT r.id,r.kind,r.title,t.application,t.jurisdiction,t.status,NULL,t.registration FROM records r JOIN ip_trademark t ON t.id=r.id WHERE r.deleted=0`).all();
  const matters = db.prepare(`SELECT l.owner source,l.target,m.status FROM links l JOIN records r ON r.id IN (l.owner,l.target) JOIN ip_matter m ON m.id=r.id WHERE r.deleted=0`).all();
  const out = [];
  for (const r of rows) {
    if (!us(r) || ended.test(r.status || '')) continue;
    const mine = matters.filter(m => m.source === r.id || m.target === r.id);
    if (mine.length && mine.every(m => m.status === 'Closed')) continue;
    const digits = String(r.application || '').replace(/\D/g, '');
    if (r.kind === 'patent' && /^\d{8}$/.test(digits)) out.push({id: r.id, kind: 'patent', title: r.title, number: digits});
    if (r.kind === 'trademark' && /^\d{8}$/.test(digits)) out.push({id: r.id, kind: 'trademark', title: r.title, number: digits});
  }
  return out;
}

// What an office event probably calls for. A hint only: the user opens the
// document and decides.
const hints = [
  [/final rejection/i, 'finalOA', 'Final rejection'],
  [/non-?final rejection/i, 'pNonFinal', 'Non-final rejection'],
  [/restriction|election/i, 'pRestriction', 'Restriction or election requirement'],
  [/missing parts|notice to file|incomplete/i, 'pMissingParts', 'Notice to file missing parts'],
  [/notice of allowance|allowability|issue fee due/i, 'pAllowance', 'Notice of allowance'],
  [/abandon/i, 'pAbandoned', 'Abandonment'],
  [/patent issue|issue notification/i, 'issued', 'Patent issued']
];
const markHints = [
  [/office action|non-final|final action|suspension/i, 'tmOA', 'Office action'],
  [/notice of allowance/i, 'tmNOA', 'Notice of allowance'],
  [/registered|registration/i, 'tmReg', 'Registered'],
  [/published|publication/i, 'tmPublished', 'Published for opposition'],
  [/abandon/i, '', 'Abandoned']
];
export function hintFor(kind, text) {
  for (const [pattern, form, label] of kind === 'patent' ? hints : markHints) if (pattern.test(text || '')) return {form, label, response: Boolean(form) && !/issued|Registered|Published/.test(label)};
  return {form: '', label: '', response: false};
}

const pickList = raw => {
  const bag = raw?.patentFileWrapperDataBag?.[0]?.eventDataBag ?? raw?.eventDataBag ?? [];
  return Array.isArray(bag) ? bag : [];
};

async function getJson(url, headers, request) {
  const response = await request(url, {headers: {Accept: 'application/json', ...headers}, redirect: 'error', signal: AbortSignal.timeout(15000)});
  if (response.status === 404) { await response.body?.cancel(); return {missing: true}; }
  if (response.status === 429 || response.status === 403 || response.status === 401) {
    await response.body?.cancel();
    return {stop: response.status === 429 ? 'The USPTO asked TaskForge to slow down (HTTP 429). The check stopped and will try again tomorrow.'
      : 'The USPTO refused the key (HTTP ' + response.status + '). Check the key in Research; the check stopped.'};
  }
  if (!response.ok) { await response.body?.cancel(); return {error: 'HTTP ' + response.status}; }
  const parts = []; let size = 0;
  for await (const chunk of response.body) { size += chunk.length; if (size > 6 * 1024 * 1024) return {error: 'Response too large'}; parts.push(chunk); }
  return {json: JSON.parse(Buffer.concat(parts).toString('utf8'))};
}

// One pass over the list, strictly one request at a time.
export async function runWatch(db, {request = fetch, readKey = savedKey, sleep = ms => new Promise(r => setTimeout(r, ms)), now = new Date(), reason = 'daily', log = request === fetch ? noteSent : () => {}} = {}) {
  const list = watchList(db).slice(0, maxPerRun);
  const state = readWatchState();
  const keys = {uspto: process.env.USPTO_API_KEY || await readKey('uspto'), tsdr: process.env.USPTO_TSDR_API_KEY || await readKey('tsdr')};
  const run = {at: now.toISOString(), reason, checked: 0, requests: 0, found: 0, skipped: 0, errors: 0, stopped: '', missed: []};
  const fresh = [];
  let first = true;
  for (const item of list) {
    const service = item.kind === 'patent' ? 'uspto' : 'tsdr';
    if (!keys[service]) { run.skipped++; run.missed.push({id: item.id, number: item.number, why: 'no key'}); continue; }
    if (!first) await sleep(pace[service]);
    first = false;
    run.requests++;
    const url = service === 'uspto'
      ? 'https://api.uspto.gov/api/v1/patent/applications/' + item.number + '/transactions'
      : 'https://tsdrapi.uspto.gov/ts/cd/casestatus/sn' + item.number + '/info.json';
    let got;
    try { got = await getJson(url, service === 'uspto' ? {'X-API-KEY': keys.uspto} : {'USPTO-API-KEY': keys.tsdr}, request); }
    catch { got = {error: 'No answer'}; }
    log(service, url, reason === 'manual' ? 'USPTO check (Check now)' : 'Daily USPTO check', got.stop ? 'stopped' : got.missing ? 404 : got.error || 200);
    if (got.stop) { run.stopped = got.stop; run.missed.push(...list.slice(list.indexOf(item)).map(x => ({id: x.id, number: x.number, why: 'check stopped'}))); break; }
    if (got.error) { run.errors++; run.missed.push({id: item.id, number: item.number, why: 'answer could not be read'}); continue; }
    if (got.missing) { run.missed.push({id: item.id, number: item.number, why: 'not found at the USPTO (unpublished, or a wrong number)'}); continue; }
    run.checked++;
    const before = state.seen[item.id];
    if (service === 'uspto') {
      const events = pickList(got.json).map(e => ({date: isoDay(e.eventDate ?? e.recordedDate), code: String(e.eventCode ?? ''), text: String(e.eventDescriptionText ?? e.eventDescription ?? '').slice(0, 200)})).filter(e => e.date);
      const keysNow = events.map(e => e.date + '|' + e.code + '|' + e.text);
      // The first check of a right only records what is already there.
      if (before) for (const [i, e] of events.entries()) if (!before.includes(keysNow[i])) fresh.push({id: item.id, kind: item.kind, title: item.title, number: item.number, date: e.date, code: e.code, text: e.text, ...hintFor('patent', e.text)});
      state.seen[item.id] = keysNow.slice(0, 500);
    } else {
      const mark = got.json?.trademarks?.[0] ?? got.json;
      const status = String(find(mark, ['extStatusDesc', 'statusDescExt', 'tm5StatusDesc', 'statusDesc', 'status']) ?? '').slice(0, 200);
      const date = isoDay(find(mark, ['statusDate']));
      const key = date + '|' + status;
      if (before && status && !before.includes(key)) fresh.push({id: item.id, kind: item.kind, title: item.title, number: item.number, date, code: '', text: 'Status: ' + status, ...hintFor('trademark', status)});
      if (status) state.seen[item.id] = [key];
    }
  }
  run.found = fresh.length;
  state.news = [...fresh.map(n => ({...n, key: n.id + '|' + n.date + '|' + n.code + '|' + n.text, foundAt: run.at})), ...state.news].slice(0, 300);
  state.log = [run, ...state.log].slice(0, keepLog);
  write(watchStateFile(), state);
  return run;
}

// Daily: from the scheduled job and at start-up, once every 20 hours.
export async function watchIfDue(db, options = {}) {
  if (!readWatch().enabled) return null;
  if (db.prepare("SELECT value FROM settings WHERE key='mode'").get()?.value === 'demo') return null;
  const last = readWatchState().log.find(r => r.reason === 'daily');
  if (last && Date.now() - Date.parse(last.at) < 20 * 3600 * 1000) return null;
  return runWatch(db, options);
}

export async function watchState(store, {readKey = savedKey} = {}) {
  const s = readWatch(), st = readWatchState(), list = watchList(store.db);
  const keys = {uspto: Boolean(process.env.USPTO_API_KEY || await readKey('uspto').catch(() => '')), tsdr: Boolean(process.env.USPTO_TSDR_API_KEY || await readKey('tsdr').catch(() => ''))};
  return {...s, keys, patents: list.filter(r => r.kind === 'patent').length, marks: list.filter(r => r.kind === 'trademark').length,
    news: st.news, log: st.log.slice(0, 14), pace, sample: store.db.prepare("SELECT value FROM settings WHERE key='mode'").get()?.value === 'demo'};
}

// POST /api/watch: turn on (with the user's agreement) or off, check now, or dismiss a finding.
export async function watchAction(store, input, {request = fetch, readKey = savedKey, sleep, job} = {}) {
  requireThat(input && typeof input === 'object', 'Unexpected fields');
  const sample = store.db.prepare("SELECT value FROM settings WHERE key='mode'").get()?.value === 'demo';
  if (input.action === 'dismiss') {
    only(input, ['action', 'key']);
    const st = readWatchState();
    requireThat(typeof input.key === 'string' && st.news.some(n => n.key === input.key), 'Finding not found', 404);
    write(watchStateFile(), {...st, news: st.news.filter(n => n.key !== input.key)});
    return watchState(store, {readKey});
  }
  requireThat(!sample, 'The USPTO check reads your own portfolio. Use it from TaskForge, not the sample workspace.');
  if (input.action === 'check') {
    only(input, ['action', 'confirmed']);
    requireThat(input.confirmed === true, 'Confirm before TaskForge contacts the USPTO.');
    const run = await runWatch(store.db, {request, readKey, sleep, reason: 'manual'});
    return {...await watchState(store, {readKey}), run};
  }
  only(input, ['action', 'enabled', 'agreed']);
  requireThat(input.action === 'save' && typeof input.enabled === 'boolean', 'Choose on or off');
  if (input.enabled) requireThat(input.agreed === true, 'Tick the box to agree to the daily check first.');
  const keys = await watchState(store, {readKey});
  if (input.enabled) requireThat(keys.keys.uspto || keys.keys.tsdr, 'Save your USPTO key (patents) or TSDR key (trademarks) in Research first.', 409);
  write(watchFile(), {enabled: input.enabled, agreedAt: input.enabled ? new Date().toISOString() : ''});
  let warning = '';
  try { const {syncJob} = await import('./reminders.js'); (job || syncJob)(); } catch (e) { warning = e.message; }
  return {...await watchState(store, {readKey}), warning};
}
export {Problem};
